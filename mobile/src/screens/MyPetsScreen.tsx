import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '../lib/api';
import { useAppTheme, type Palette } from '../lib/theme';
import { ApiError, Pet, PetUpdatePayload } from '../types';

// Экран «Мои питомцы» — управление своими объявлениями (как на сайте)
export default function MyPetsScreen({ onBack, onOpenPet }: { onBack: () => void; onOpenPet: (pet: Pet) => void }) {
  const { c } = useAppTheme();
  const styles = makeStyles(c);
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Pet | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPets(await api.getMyPets());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось загрузить ваши объявления');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function markFound(pet: Pet) {
    Alert.alert('Питомец найден?', `Пометить «${pet.name ?? `#${pet.id}`}» как найденного?`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Да, найден',
        style: 'default',
        onPress: () => {
          void (async () => {
            setBusyId(pet.id);
            setError(null);
            try {
              await api.markPetFound(pet.id);
              await load();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Ошибка');
            } finally {
              setBusyId(null);
            }
          })();
        },
      },
    ]);
  }

  async function removePet(pet: Pet) {
    Alert.alert('Удалить объявление?', `«${pet.name ?? `#${pet.id}`}» будет удалено безвозвратно.`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusyId(pet.id);
            setError(null);
            try {
              await api.deletePet(pet.id);
              await load();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Ошибка');
            } finally {
              setBusyId(null);
            }
          })();
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.btnBack} onPress={onBack}>
          <Text style={styles.btnBackText}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Мои питомцы</Text>
      </View>

      {error !== null && (
        <View style={styles.alertError}>
          <Text style={styles.alertErrorText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.accent} size="large" />
        </View>
      ) : pets.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>У вас пока нет объявлений</Text>
          <Text style={styles.emptyHint}>Создайте объявление на главном экране.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {pets.map((pet) => (
            <View key={pet.id} style={styles.card}>
              <View style={styles.cardRow}>
                {pet.photo_url ? (
                  <Image source={{ uri: pet.photo_url }} style={styles.photo} />
                ) : (
                  <View style={[styles.photo, styles.photoPlaceholder]}>
                    <Text style={styles.photoPlaceholderText}>🐾</Text>
                  </View>
                )}
                <View style={styles.cardBody}>
                  <View style={styles.cardTop}>
                    <TouchableOpacity onPress={() => onOpenPet(pet)} activeOpacity={0.7}>
                      <Text style={styles.petName}>{pet.name || `#${pet.id}`}</Text>
                    </TouchableOpacity>
                    <View
                      style={[
                        styles.badge,
                        pet.status === 'found' ? styles.badgeFound : styles.badgeActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          pet.status === 'found' ? styles.badgeTextFound : styles.badgeTextActive,
                        ]}
                      >
                        {pet.status === 'found' ? 'Найден' : 'Ищут'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.petSub}>
                    {pet.species}
                    {pet.breed ? ` · ${pet.breed}` : ''}
                  </Text>
                  {pet.comment ? (
                    <Text style={styles.comment} numberOfLines={3}>
                      {pet.comment}
                    </Text>
                  ) : null}
                  <Text style={styles.petId}>ID: {pet.id}</Text>

                  <View style={styles.actions}>
                    <TouchableOpacity style={styles.btnGhost} onPress={() => setEditing(pet)} disabled={busyId === pet.id}>
                      <Text style={styles.btnGhostText}>✏️ Редактировать</Text>
                    </TouchableOpacity>
                    {pet.status === 'active' && (
                      <TouchableOpacity
                        style={styles.btnPrimary}
                        onPress={() => void markFound(pet)}
                        disabled={busyId === pet.id}
                      >
                        <Text style={styles.btnPrimaryText}>✅ Найден</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.btnDanger}
                      onPress={() => void removePet(pet)}
                      disabled={busyId === pet.id}
                    >
                      <Text style={styles.btnDangerText}>🗑 Удалить</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {pet.possible_matches && pet.possible_matches.length > 0 && (
                <View style={styles.matchesBlock}>
                  <Text style={styles.matchesTitle}>Возможно, это ваш питомец</Text>
                  {pet.possible_matches.map((m) => (
                    <TouchableOpacity key={m.id} style={styles.matchItem} onPress={() => onOpenPet(pet)} activeOpacity={0.7}>
                      {m.photo_url ? (
                        <Image source={{ uri: m.photo_url }} style={styles.matchPhoto} />
                      ) : (
                        <View style={[styles.matchPhoto, styles.photoPlaceholder]}>
                          <Text style={styles.photoPlaceholderText}>🐾</Text>
                        </View>
                      )}
                      <View style={styles.matchBody}>
                        <Text style={styles.matchName}>{m.name || `#${m.id}`}</Text>
                        <Text style={styles.matchSub}>
                          {m.species}
                          {m.breed ? ` · ${m.breed}` : ''}
                        </Text>
                        <Text style={styles.matchSub}>{m.report_type === 'found' ? 'Кто-то нашёл' : 'Кто-то потерял'}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {editing !== null && (
        <EditPetModal
          key={editing.id}
          pet={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </ScrollView>
  );
}

function EditPetModal({ pet, onClose, onSaved }: { pet: Pet; onClose: () => void; onSaved: () => void }) {
  const { c } = useAppTheme();
  const styles = makeStyles(c);
  const [name, setName] = useState(pet.name ?? '');
  const [species, setSpecies] = useState(pet.species);
  const [breed, setBreed] = useState(pet.breed ?? '');
  const [street, setStreet] = useState(pet.street);
  const [comment, setComment] = useState(pet.comment);
  const [contactPhone, setContactPhone] = useState(pet.contact_phone ?? '');
  const [contactEmail, setContactEmail] = useState(pet.contact_email ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (!species.trim()) {
      setError('Укажите вид животного.');
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {
      setError('Укажите телефон или email для связи.');
      return;
    }
    setSaving(true);
    try {
      const payload: PetUpdatePayload = {
        name: name.trim(),
        species: species.trim(),
        breed: breed.trim() || null,
        street: street.trim(),
        comment: comment.trim(),
        contact_phone: contactPhone.trim() || null,
        contact_email: contactEmail.trim() || null,
      };
      await api.updatePet(pet.id, payload);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Редактирование</Text>
          {error !== null && (
            <View style={styles.alertError}>
              <Text style={styles.alertErrorText}>{error}</Text>
            </View>
          )}
          <Text style={styles.fieldLabel}>Кличка</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={100} placeholderTextColor={c.subtext} />
          <Text style={styles.fieldLabel}>Вид животного *</Text>
          <TextInput style={styles.input} value={species} onChangeText={setSpecies} maxLength={50} placeholderTextColor={c.subtext} />
          <Text style={styles.fieldLabel}>Порода</Text>
          <TextInput style={styles.input} value={breed} onChangeText={setBreed} maxLength={100} placeholderTextColor={c.subtext} />
          <Text style={styles.fieldLabel}>Улица / район</Text>
          <TextInput style={styles.input} value={street} onChangeText={setStreet} maxLength={100} placeholderTextColor={c.subtext} />
          <Text style={styles.fieldLabel}>Особые приметы</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={2000}
            placeholderTextColor={c.subtext}
          />
          <Text style={styles.fieldLabel}>Телефон</Text>
          <TextInput style={styles.input} value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" maxLength={100} placeholderTextColor={c.subtext} />
          <Text style={styles.fieldLabel}>Email</Text>
          <TextInput style={styles.input} value={contactEmail} onChangeText={setContactEmail} autoCapitalize="none" keyboardType="email-address" maxLength={100} placeholderTextColor={c.subtext} />

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnGhost} onPress={onClose} disabled={saving}>
              <Text style={styles.btnGhostText}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={() => void save()} disabled={saving}>
              <Text style={styles.btnPrimaryText}>{saving ? 'Сохраняем…' : 'Сохранить'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, paddingBottom: 32, gap: 16 },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
    title: { color: c.text, fontSize: 22, fontWeight: '800', flex: 1 },
    btnBack: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.softBg,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    btnBackText: { color: c.softText, fontWeight: '600', fontSize: 14 },

    center: { paddingVertical: 40, alignItems: 'center' },
    list: { gap: 14 },
    card: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 16,
      gap: 12,
    },
    cardRow: { flexDirection: 'row', gap: 12 },
    photo: { width: 96, height: 96, borderRadius: 12, backgroundColor: c.softBg },
    photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    photoPlaceholderText: { fontSize: 34, opacity: 0.4 },
    cardBody: { flex: 1, gap: 4 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
    petName: { color: c.text, fontSize: 17, fontWeight: '700', flexShrink: 1 },
    petSub: { color: c.subtext, fontSize: 13 },
    comment: { color: c.text, fontSize: 13, lineHeight: 18, marginTop: 2 },
    petId: { color: c.subtext, fontSize: 11, marginTop: 2 },
    badge: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderWidth: 1,
    },
    badgeActive: { backgroundColor: c.badgeBg, borderColor: c.badgeText },
    badgeFound: { backgroundColor: c.okBg, borderColor: c.okBorder },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeTextActive: { color: c.badgeText },
    badgeTextFound: { color: c.okText },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
    btnPrimary: {
      borderRadius: 12,
      backgroundColor: c.accent,
      paddingHorizontal: 14,
      paddingVertical: 9,
    },
    btnPrimaryText: { color: c.onAccent, fontWeight: '700', fontSize: 13 },
    btnGhost: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.softBg,
      paddingHorizontal: 14,
      paddingVertical: 9,
    },
    btnGhostText: { color: c.softText, fontWeight: '600', fontSize: 13 },
    btnDanger: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(225,29,72,0.35)',
      backgroundColor: 'rgba(225,29,72,0.08)',
      paddingHorizontal: 14,
      paddingVertical: 9,
    },
    btnDangerText: { color: '#E11D48', fontWeight: '600', fontSize: 13 },

    matchesBlock: {
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingTop: 12,
      gap: 8,
    },
    matchesTitle: { color: c.text, fontSize: 14, fontWeight: '700' },
    matchItem: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    matchPhoto: { width: 48, height: 48, borderRadius: 10, backgroundColor: c.softBg },
    matchBody: { flex: 1 },
    matchName: { color: c.text, fontSize: 14, fontWeight: '600' },
    matchSub: { color: c.subtext, fontSize: 12 },

    alertError: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(225,29,72,0.4)',
      backgroundColor: 'rgba(225,29,72,0.12)',
      padding: 12,
    },
    alertErrorText: { color: '#B91C1C', fontSize: 13 },

    emptyBox: {
      borderRadius: 16,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.border,
      paddingVertical: 48,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: { color: c.text, fontSize: 16, fontWeight: '600' },
    emptyHint: { color: c.subtext, fontSize: 13 },

    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.65)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      gap: 4,
      maxHeight: '92%',
    },
    modalTitle: { color: c.text, fontSize: 19, fontWeight: '800', marginBottom: 8 },
    fieldLabel: { color: c.subtext, fontSize: 12, fontWeight: '600', marginTop: 8, marginBottom: 4 },
    input: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.inputBg,
      color: c.text,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 15,
    },
    textarea: { minHeight: 80, textAlignVertical: 'top' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  });
