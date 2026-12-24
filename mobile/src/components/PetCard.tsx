import { useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '../lib/api';
import { yandexMapsUrl } from '../lib/geo';
import { Pet } from '../types';

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

export function formatDateTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = RU_MONTHS[d.getMonth()];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hh}:${mm}`;
}

interface PetCardProps {
  pet: Pet;
  onOpen: (pet: Pet) => void;
}

export default function PetCard({ pet, onOpen }: PetCardProps) {
  const [showContact, setShowContact] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const isFound = pet.status === 'found';

  async function sendReport() {
    if (!reason.trim()) {
      setReportError('Укажите причину');
      return;
    }
    setSending(true);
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
      setReportError(err instanceof Error ? err.message : 'Не удалось отправить жалобу');
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.card}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => onOpen(pet)}>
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
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.body}
        onPress={() => onOpen(pet)}
      >
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {pet.name ?? 'Без имени'}
          </Text>
          <View style={styles.titleBadges}>
            <View style={styles.speciesPill}>
              <Text style={styles.speciesText} numberOfLines={1}>
                {pet.species}
                {pet.breed ? ` · ${pet.breed}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {pet.street ? (
          <TouchableOpacity
            style={styles.streetRow}
            onPress={() => void Linking.openURL(yandexMapsUrl(pet.latitude, pet.longitude, pet.street))}
          >
            <Text style={styles.pin}>📍</Text>
            <Text style={[styles.street, styles.streetLink]} numberOfLines={1}>
              {pet.street}
            </Text>
          </TouchableOpacity>
        ) : null}

        {pet.comment ? (
          <Text style={styles.comment} numberOfLines={2}>
            {pet.comment}
          </Text>
        ) : null}

        {/* Время отправки объявления на сайт, а не время одобрения модерацией. */}
        <Text style={styles.datetime}>{formatDateTime(pet.created_at)}</Text>
      </TouchableOpacity>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.contactButton}
          onPress={() => setShowContact((v) => !v)}
        >
          <Text style={styles.contactButtonText}>{showContact ? 'Скрыть' : 'Связаться'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reportButton} onPress={() => setReportOpen(true)}>
          <Text style={styles.reportButtonText}>Пожаловаться</Text>
        </TouchableOpacity>
      </View>

      {showContact && (
        <View style={styles.contactBlock}>
          <Text style={styles.contactLabel}>Контакты:</Text>
          {pet.contact_phone ? (
            <TouchableOpacity onPress={() => void Linking.openURL(`tel:${pet.contact_phone}`)}>
              <Text style={styles.contactPhone}>Тел: {pet.contact_phone}</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.contactValue}>Тел: {pet.contact_phone ?? 'Телефон не указан'}</Text>
          )}
        </View>
      )}

      {pet.moderation_status === 'approved' && (
        <Text style={styles.aiVerified}>✓ Проверено AI</Text>
      )}

      <Modal visible={reportOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Пожаловаться на «{pet.name ?? 'Без имени'}»
            </Text>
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
                  placeholderTextColor="#64748B"
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.reportButton} onPress={() => setReportOpen(false)}>
                    <Text style={styles.reportButtonText}>Отмена</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.contactButton}
                    onPress={() => void sendReport()}
                    disabled={sending}
                  >
                    <Text style={styles.contactButtonText}>{sending ? 'Отправка...' : 'Отправить'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  photoWrap: { aspectRatio: 16 / 9, backgroundColor: '#F1F5F9' },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  photoPaw: { fontSize: 56, opacity: 0.4 },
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
  badgeTextLost: { color: '#B45309' },
  badgeTextFound: { color: '#15803D' },
  body: { padding: 16, gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleBadges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiVerified: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  name: { color: '#0F172A', fontSize: 18, fontWeight: '700', flexShrink: 1 },
  speciesPill: {
    backgroundColor: 'rgba(15,23,42,0.1)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    maxWidth: '50%',
  },
  speciesText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  streetRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pin: { fontSize: 13, color: '#E11D48' },
  street: { color: '#334155', fontSize: 14, flexShrink: 1 },
  streetLink: { textDecorationLine: 'underline' },
  comment: { color: '#334155', fontSize: 14, lineHeight: 20 },
  datetime: { color: '#64748B', fontSize: 12, marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  contactButton: {
    flex: 1,
    backgroundColor: '#E11D48',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  contactButtonText: { color: '#F8FAFC', fontWeight: '700', fontSize: 14 },
  reportButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportButtonText: { color: '#334155', fontWeight: '600', fontSize: 14 },
  contactBlock: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    backgroundColor: 'rgba(245,158,11,0.1)',
    padding: 12,
    gap: 2,
  },
  contactLabel: { color: '#B45309', fontWeight: '700', fontSize: 14 },
  contactPhone: { color: '#E2E8F0', fontSize: 14 },
  contactValue: { color: '#E2E8F0', fontSize: 14 },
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
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    padding: 20,
  },
  modalTitle: { color: '#0F172A', fontSize: 19, fontWeight: '700' },
  modalSubtitle: { color: '#64748B', fontSize: 13, marginTop: 4, marginBottom: 14 },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    color: '#0F172A',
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
  successText: { color: '#15803D', fontSize: 14 },
  errorBox: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(225,29,72,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(225,29,72,0.4)',
    padding: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 14 },
});
