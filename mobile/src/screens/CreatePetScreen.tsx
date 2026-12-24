import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { api } from '../lib/api';
import { reverseGeocodeStreet } from '../lib/geo';
import MapPicker from './MapPicker';

interface CreatePetScreenProps {
  onCreated: () => void;
  onBack: () => void;
}

export default function CreatePetScreen({ onCreated, onBack }: CreatePetScreenProps) {
  const [reportType, setReportType] = useState<'lost' | 'found'>('lost');
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [breed, setBreed] = useState('');
  const [street, setStreet] = useState('');
  const [comment, setComment] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [photo, setPhoto] = useState<{ uri: string; name: string; mimeType: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streetLoading, setStreetLoading] = useState(false);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const autoStreetRef = useRef<string | null>(null);
  const geocodeSeqRef = useRef(0);
  const aiSeqRef = useRef(0);

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Нужно разрешение', 'Разрешите доступ к галерее в настройках.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0];
      const picked = {
        uri: asset.uri,
        name: asset.fileName ?? `photo_${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? 'image/jpeg',
      };
      setPhoto(picked);
      setError(null);
      setAiHint(null);

      // AI-проверка фото: не животное -> отклоняем, иначе автозаполнение вида/породы.
      const seq = ++aiSeqRef.current;
      setAiChecking(true);
      try {
        const analysis = await api.analyzePhoto(picked);
        if (seq !== aiSeqRef.current) return;
        if (!analysis.animal) {
          setPhoto(null);
          setAiHint(null);
          setError('На фото не распознано животное. Выберите фотографию питомца.');
          return;
        }
        if (analysis.species && species.trim() === '') setSpecies(analysis.species);
        if (analysis.breed && breed.trim() === '') setBreed(analysis.breed);
        setAiHint(analysis.species ? `Похоже, это ${analysis.species}. Проверьте вид и породу.` : null);
      } catch {
        // AI недоступен (503 / сеть) — принимаем фото без проверки.
      } finally {
        if (seq === aiSeqRef.current) setAiChecking(false);
      }
    }
  }

  function handleMapPick(lat: number, lng: number) {
    setLatitude(lat);
    setLongitude(lng);
    if (street.trim() && street.trim() !== autoStreetRef.current) {
      return;
    }
    setStreetLoading(true);
    const seq = ++geocodeSeqRef.current;
    reverseGeocodeStreet(lat, lng)
      .then((value) => {
        if (value && seq === geocodeSeqRef.current) {
          autoStreetRef.current = value;
          setStreet(value);
        }
      })
      .finally(() => {
        if (seq === geocodeSeqRef.current) setStreetLoading(false);
      });
  }

  async function submit() {
    if (!species.trim()) {
      setError('Напишите вид животного');
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {
      setError('Укажите email или телефон для связи');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await api.createPet({
        name: name.trim() || undefined,
        species: species.trim(),
        breed: breed.trim() || undefined,
        street: street.trim() || undefined,
        comment: comment.trim(),
        latitude,
        longitude,
        report_type: reportType,
        contact_email: contactEmail.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        photo,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать объявление');
    } finally {
      setSending(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.switchRow}>
        <TouchableOpacity
          style={[styles.typeButton, reportType === 'lost' && styles.typeButtonActive]}
          onPress={() => setReportType('lost')}
        >
          <Text style={[styles.typeText, reportType === 'lost' && styles.typeTextActive]}>
            Потерялся
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeButton, reportType === 'found' && styles.typeButtonActive]}
          onPress={() => setReportType('found')}
        >
          <Text style={[styles.typeText, reportType === 'found' && styles.typeTextActive]}>
            Найден
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Кличка (необязательно)</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Барсик" placeholderTextColor="#64748B" />

      <Text style={styles.label}>Вид животного *</Text>
      <TextInput
        style={styles.input}
        value={species}
        onChangeText={setSpecies}
        placeholder="Напишите сами: кошка, ёж, попугай…"
        placeholderTextColor="#64748B"
        maxLength={50}
      />

      <Text style={styles.label}>Порода / подвид (необязательно)</Text>
      <TextInput
        style={styles.input}
        value={breed}
        onChangeText={setBreed}
        placeholder="Например: мейн-кун, африканский ёж"
        placeholderTextColor="#64748B"
        maxLength={100}
      />

      <Text style={styles.label}>Улица / район</Text>
      <TextInput style={styles.input} value={street} onChangeText={setStreet} placeholder="подставим по карте, если оставите пустым" placeholderTextColor="#64748B" />
      {streetLoading && <Text style={styles.hint}>Определяем улицу...</Text>}

      <Text style={styles.label}>Место на карте</Text>
      {latitude !== undefined && longitude !== undefined ? (
        <Text style={styles.coords}>
          Выбрано: {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </Text>
      ) : (
        <Text style={styles.coordsHint}>Карта появится после первого выбора точки ниже</Text>
      )}
      <MapPicker onPick={handleMapPick} />

      <Text style={styles.label}>Описание (необязательно)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={comment}
        onChangeText={setComment}
        multiline
        placeholder="Приметы, обстоятельства, где видели"
        placeholderTextColor="#64748B"
      />

      <Text style={styles.label}>Email для связи</Text>
      <TextInput style={styles.input} value={contactEmail} onChangeText={setContactEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" placeholderTextColor="#64748B" />

      <Text style={styles.label}>Телефон / Telegram</Text>
      <TextInput style={styles.input} value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" placeholder="+7 ..." placeholderTextColor="#64748B" />

      <Text style={styles.label}>Фото</Text>
      <View style={styles.photoRow}>
        {photo !== null && <Image source={{ uri: photo.uri }} style={styles.photoPreview} />}
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.photoButton} onPress={pickPhoto} disabled={aiChecking}>
            <Text style={styles.photoButtonText}>
              {photo === null ? 'Выбрать фото' : 'Заменить фото'}
            </Text>
          </TouchableOpacity>
          {aiChecking && <Text style={styles.aiChecking}>AI проверяет фото…</Text>}
          {!aiChecking && aiHint !== null && <Text style={styles.aiHint}>{aiHint}</Text>}
        </View>
      </View>

      {error !== null && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.primaryButton} onPress={submit} disabled={sending}>
        {sending ? (
          <ActivityIndicator color="#F8FAFC" />
        ) : (
          <Text style={styles.primaryButtonText}>Опубликовать</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Назад</Text>
      </TouchableOpacity>
      <View />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 8 },
  switchRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  typeButtonActive: { backgroundColor: '#E11D48', borderColor: '#E11D48' },
  typeText: { color: '#334155', fontWeight: '600' },
  typeTextActive: { color: '#F8FAFC', fontWeight: '700' },
  label: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#0F172A',
    fontSize: 15,
  },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: '#E11D48', borderColor: '#E11D48' },
  chipText: { color: '#334155', fontSize: 13 },
  chipTextActive: { color: '#F8FAFC', fontWeight: '700' },
  coords: { color: '#15803D', fontSize: 13 },
  hint: { color: '#64748B', fontSize: 12, marginTop: 4 },
  coordsHint: { color: '#64748B', fontSize: 13 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoPreview: { width: 72, height: 72, borderRadius: 12 },
  photoButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  photoButtonText: { color: '#334155' },
  error: { color: '#B91C1C', marginTop: 8 },
  aiChecking: { color: '#64748B', fontSize: 12, marginTop: 6 },
  aiHint: { color: '#B45309', fontSize: 12, marginTop: 6 },
  primaryButton: {
    backgroundColor: '#E11D48',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryButtonText: { color: '#F8FAFC', fontWeight: '700', fontSize: 16 },
  backButton: { marginTop: 12, alignItems: 'center' },
  backText: { color: '#64748B' },
});
