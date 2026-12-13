import { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '../lib/api';
import { yandexMapsUrl } from '../lib/geo';
import { Pet } from '../types';

interface DetailScreenProps {
  pet: Pet;
  onBack: () => void;
}

export default function DetailScreen({ pet, onBack }: DetailScreenProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const isFound = pet.status === 'found';

  const mapsUrl =
    pet.latitude !== null && pet.longitude !== null
      ? `https://yandex.ru/maps/?pt=${pet.longitude},${pet.latitude}&z=17&l=map`
      : null;

  async function markFound() {
    setBusy(true);
    try {
      await api.markPetFound(pet.id);
      Alert.alert('Готово', 'Объявление помечено как найденное.');
      onBack();
    } catch (err) {
      Alert.alert('Ошибка', err instanceof Error ? err.message : 'Не удалось выполнить');
    } finally {
      setBusy(false);
    }
  }

  async function sendReport() {
    if (!reason.trim()) {
      setReportError('Укажите причину');
      return;
    }
    setBusy(true);
    setReportError(null);
    try {
      await api.reportPet(pet.id, reason.trim());
      setDone(true);
      setTimeout(() => {
        setReportOpen(false);
        setDone(false);
        setReason('');
      }, 1200);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Не удалось отправить');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.photoWrap}>
          {pet.photo_url ? (
            <Image source={{ uri: pet.photo_url }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.photoPaw}>🐾</Text>
            </View>
          )}
          <View style={[styles.badge, isFound ? styles.badgeFound : styles.badgeLost]}>
            <Text style={[styles.badgeText, isFound ? styles.badgeTextFound : styles.badgeTextLost]}>
              {isFound ? 'Найден' : 'Ищут'}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.name}>{pet.name ?? 'Без имени'}</Text>
            <View style={styles.speciesPill}>
              <Text style={styles.speciesText}>
                {pet.species}
                {pet.breed ? ` · ${pet.breed}` : ''}
              </Text>
            </View>
          </View>

          {pet.street ? (
            <TouchableOpacity
              style={styles.streetRow}
              onPress={() => void Linking.openURL(yandexMapsUrl(pet.latitude, pet.longitude, pet.street))}
            >
              <Text style={styles.pin}>📍</Text>
              <Text style={[styles.street, styles.streetLink]}>{pet.street}</Text>
            </TouchableOpacity>
          ) : null}

          {pet.comment !== null && <Text style={styles.comment}>{pet.comment}</Text>}

          <View style={styles.contactBlock}>
            <Text style={styles.contactLabel}>Контакты:</Text>
            {pet.contact_phone !== null && (
              <TouchableOpacity onPress={() => void Linking.openURL(`tel:${pet.contact_phone ?? ''}`)}>
                <Text style={styles.contactValue}>Тел: {pet.contact_phone}</Text>
              </TouchableOpacity>
            )}
            {pet.contact_email !== null && <Text style={styles.contactValue}>{pet.contact_email}</Text>}
          </View>

          {mapsUrl !== null && (
            <TouchableOpacity onPress={() => void Linking.openURL(mapsUrl)} style={styles.mapButton}>
              <Text style={styles.mapButtonText}>📍 Открыть место на Яндекс.Картах</Text>
            </TouchableOpacity>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.primaryButton} onPress={markFound} disabled={busy}>
              <Text style={styles.primaryButtonText}>Питомец найден</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.ghostButton}
              onPress={() => setReportOpen(true)}
              disabled={busy}
            >
              <Text style={styles.ghostButtonText}>Пожаловаться</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Ко всем объявлениям</Text>
      </TouchableOpacity>

      <Modal visible={reportOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Пожаловаться на «{pet.name ?? 'Без имени'}»</Text>
            <Text style={styles.modalSubtitle}>
              Расскажите, что не так с объявлением. Модераторы проверят его.
            </Text>
            {done ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>Жалоба отправлена. Спасибо!</Text>
              </View>
            ) : (
              <>
                {reportError !== null && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{reportError}</Text>
                  </View>
                )}
                <TextInput
                  style={styles.modalInput}
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  maxLength={500}
                  placeholder="Например: это не мой питомец..."
                  placeholderTextColor="#71717a"
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.ghostButton}
                    onPress={() => setReportOpen(false)}
                  >
                    <Text style={styles.ghostButtonText}>Отмена</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => void sendReport()}
                    disabled={busy}
                  >
                    <Text style={styles.primaryButtonText}>{busy ? 'Отправка...' : 'Отправить'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c' },
  content: { padding: 16, gap: 12 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27303f',
    backgroundColor: '#1c212b',
    overflow: 'hidden',
  },
  photoWrap: { aspectRatio: 16 / 9, backgroundColor: '#27303f' },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPaw: { fontSize: 64, opacity: 0.4 },
  badge: {
    position: 'absolute',
    left: 12,
    top: 12,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeLost: { borderColor: 'rgba(245,158,11,0.4)', backgroundColor: 'rgba(245,158,11,0.15)' },
  badgeFound: { borderColor: 'rgba(34,197,94,0.4)', backgroundColor: 'rgba(34,197,94,0.15)' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  badgeTextLost: { color: '#fbbf24' },
  badgeTextFound: { color: '#4ade80' },
  body: { padding: 20, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { color: '#fafafa', fontSize: 22, fontWeight: '700', flexShrink: 1 },
  speciesPill: {
    backgroundColor: 'rgba(63,63,70,0.4)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  speciesText: { color: '#e4e4e7', fontSize: 12, fontWeight: '600' },
  streetRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pin: { fontSize: 14, color: '#f97316' },
  street: { color: '#d4d4d8', fontSize: 14, flexShrink: 1 },
  streetLink: { textDecorationLine: 'underline' },
  comment: { color: '#e4e4e7', fontSize: 15, lineHeight: 22 },
  contactBlock: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    backgroundColor: 'rgba(245,158,11,0.1)',
    padding: 12,
    gap: 2,
  },
  contactLabel: { color: '#fbbf24', fontWeight: '700', fontSize: 14 },
  contactValue: { color: '#e4e4e7', fontSize: 14 },
  mapButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    backgroundColor: 'rgba(245,158,11,0.1)',
    paddingVertical: 12,
    alignItems: 'center',
  },
  mapButtonText: { color: '#fbbf24', fontWeight: '600', fontSize: 14 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  primaryButton: {
    flex: 1,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#12151c', fontWeight: '700' },
  ghostButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostButtonText: { color: '#d4d4d8', fontWeight: '600' },
  backButton: { alignItems: 'center', paddingVertical: 8 },
  backText: { color: '#a1a1aa', fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27303f',
    backgroundColor: '#1c212b',
    padding: 20,
  },
  modalTitle: { color: '#fafafa', fontSize: 19, fontWeight: '700' },
  modalSubtitle: { color: '#a1a1aa', fontSize: 13, marginTop: 4, marginBottom: 14 },
  modalInput: {
    backgroundColor: '#12151c',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    padding: 12,
    color: '#fafafa',
    minHeight: 96,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  successBox: {
    marginTop: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.4)',
    padding: 12,
  },
  successText: { color: '#4ade80', fontSize: 14 },
  errorBox: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    padding: 12,
  },
  errorText: { color: '#f87171', fontSize: 14 },
});
