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
import { Pet } from '../types';

interface DetailScreenProps {
  pet: Pet;
  onBack: () => void;
}

export default function DetailScreen({ pet, onBack }: DetailScreenProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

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
    if (!reason.trim()) return;
    setBusy(true);
    try {
      await api.reportPet(pet.id, reason.trim());
      setReportOpen(false);
      setReason('');
      Alert.alert('Спасибо', 'Жалоба отправлена на модерацию.');
    } catch (err) {
      Alert.alert('Ошибка', err instanceof Error ? err.message : 'Не удалось отправить');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {pet.photo_url ? (
        <Image source={{ uri: pet.photo_url }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]}>
          <Text style={styles.placeholderText}>🐾</Text>
        </View>
      )}

      <View style={styles.headerRow}>
        <Text style={styles.name}>{pet.name ?? 'Без имени'}</Text>
        <Text style={pet.report_type === 'found' ? styles.badgeFound : styles.badgeLost}>
          {pet.report_type === 'found' ? 'Найден' : 'Потерялся'}
        </Text>
      </View>
      <Text style={styles.meta}>
        {pet.species}
        {pet.breed ? ` · ${pet.breed}` : ''}
      </Text>
      <Text style={styles.street}>{pet.street}</Text>
      <Text style={styles.comment}>{pet.comment}</Text>

      <Text style={styles.sectionTitle}>Контакты</Text>
      {pet.contact_phone !== null && (
        <TouchableOpacity
          onPress={() => void Linking.openURL(`tel:${pet.contact_phone ?? ''}`)}
        >
          <Text style={styles.contactLink}>{pet.contact_phone}</Text>
        </TouchableOpacity>
      )}
      {pet.contact_email !== null && <Text style={styles.contact}>{pet.contact_email}</Text>}

      {mapsUrl !== null && (
        <TouchableOpacity onPress={() => void Linking.openURL(mapsUrl)} style={styles.mapButton}>
          <Text style={styles.mapButtonText}>Открыть место на Яндекс.Картах</Text>
        </TouchableOpacity>
      )}

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.primaryButton} onPress={markFound} disabled={busy}>
          <Text style={styles.primaryButtonText}>Питомец найден</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => setReportOpen(true)}
          disabled={busy}
        >
          <Text style={styles.secondaryButtonText}>Жалоба</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Ко всем объявлениям</Text>
      </TouchableOpacity>

      <Modal visible={reportOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Жалоба на объявление</Text>
            <TextInput
              style={styles.modalInput}
              value={reason}
              onChangeText={setReason}
              multiline
              placeholder="Причина жалобы"
              placeholderTextColor="#71717a"
            />
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.primaryButton} onPress={sendReport} disabled={busy}>
                <Text style={styles.primaryButtonText}>Отправить</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setReportOpen(false)}
              >
                <Text style={styles.secondaryButtonText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c' },
  content: { padding: 16, gap: 10 },
  photo: { width: '100%', height: 220, borderRadius: 16 },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1c212b',
  },
  placeholderText: { fontSize: 64 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { color: '#fafafa', fontSize: 24, fontWeight: '700', flexShrink: 1 },
  badgeLost: { color: '#fbbf24', fontSize: 12, fontWeight: '700' },
  badgeFound: { color: '#4ade80', fontSize: 12, fontWeight: '700' },
  meta: { color: '#d4d4d8', fontSize: 14 },
  street: { color: '#a1a1aa', fontSize: 14 },
  comment: { color: '#e4e4e7', fontSize: 15, lineHeight: 22, marginTop: 6 },
  sectionTitle: { color: '#fafafa', fontSize: 16, fontWeight: '700', marginTop: 12 },
  contact: { color: '#d4d4d8', fontSize: 15 },
  contactLink: { color: '#f97316', fontSize: 15 },
  mapButton: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f97316',
    paddingVertical: 12,
    alignItems: 'center',
  },
  mapButtonText: { color: '#f97316', fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  primaryButton: {
    flex: 1,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#12151c', fontWeight: '700' },
  secondaryButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#d4d4d8', fontWeight: '600' },
  backButton: { marginTop: 12, alignItems: 'center', paddingVertical: 8 },
  backText: { color: '#a1a1aa' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: { backgroundColor: '#1c212b', borderRadius: 16, padding: 20, width: '100%' },
  modalTitle: { color: '#fafafa', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  modalInput: {
    backgroundColor: '#12151c',
    borderRadius: 12,
    padding: 12,
    color: '#fafafa',
    minHeight: 90,
    textAlignVertical: 'top',
  },
});
