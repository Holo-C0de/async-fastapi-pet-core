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
            {pet.moderation_status === 'approved' && (
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>✓ Проверено AI</Text>
              </View>
            )}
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

        <Text style={styles.datetime}>{formatDateTime(pet.published_at ?? pet.created_at)}</Text>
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
                  placeholderTextColor="#71717a"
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
    backgroundColor: '#1c212b',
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
  badgeTextLost: { color: '#fbbf24' },
  badgeTextFound: { color: '#4ade80' },
  body: { padding: 16, gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleBadges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiBadge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.4)',
    backgroundColor: 'rgba(34,197,94,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  aiBadgeText: { color: '#4ade80', fontSize: 10, fontWeight: '600' },
  name: { color: '#fafafa', fontSize: 18, fontWeight: '700', flexShrink: 1 },
  speciesPill: {
    backgroundColor: 'rgba(63,63,70,0.4)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    maxWidth: '50%',
  },
  speciesText: { color: '#e4e4e7', fontSize: 12, fontWeight: '600' },
  streetRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pin: { fontSize: 13, color: '#f97316' },
  street: { color: '#d4d4d8', fontSize: 14, flexShrink: 1 },
  streetLink: { textDecorationLine: 'underline' },
  comment: { color: '#d4d4d8', fontSize: 14, lineHeight: 20 },
  datetime: { color: '#a1a1aa', fontSize: 12, marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  contactButton: {
    flex: 1,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  contactButtonText: { color: '#12151c', fontWeight: '700', fontSize: 14 },
  reportButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportButtonText: { color: '#d4d4d8', fontWeight: '600', fontSize: 14 },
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
  contactLabel: { color: '#fbbf24', fontWeight: '700', fontSize: 14 },
  contactPhone: { color: '#e4e4e7', fontSize: 14 },
  contactValue: { color: '#e4e4e7', fontSize: 14 },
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
