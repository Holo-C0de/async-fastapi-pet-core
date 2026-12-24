import { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ANIMAL_CONTROL_ENTRIES } from '../data/animalControl';
import { localizeAnimalControlEntry } from '../data/animalControlTranslations';
import { useAppTheme, type Palette } from '../lib/theme';

// Справочник служб отлова безнадзорных животных (как на сайте)
export default function AnimalControlScreen({ onBack }: { onBack: () => void }) {
  const { c } = useAppTheme();
  const styles = makeStyles(c);
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    const localized = ANIMAL_CONTROL_ENTRIES.map((entry) => localizeAnimalControlEntry(entry, 'ru'));
    const q = query.trim().toLowerCase();
    return localized
      .filter((entry) => {
        if (!q) return true;
        return [entry.localizedCity, entry.localizedCountry, entry.city, entry.country, entry.service, ...entry.phones].some(
          (value) => value.toLowerCase().includes(q),
        );
      })
      .sort((a, b) => a.localizedCity.localeCompare(b.localizedCity, 'ru'));
  }, [query]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.btnBack} onPress={onBack}>
          <Text style={styles.btnBackText}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Отлов животных</Text>
      </View>

      <Text style={styles.note}>
        Службы отлова безнадзорных животных: телефоны и ссылки на официальные источники. Позвоните, если на улице
        пострадало или агрессивно ведёт себя бездомное животное.
      </Text>

      <TextInput
        style={styles.searchInput}
        value={query}
        onChangeText={setQuery}
        placeholder="Поиск по городу или стране…"
        placeholderTextColor={c.subtext}
      />

      {entries.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Ничего не нашлось</Text>
          <Text style={styles.emptyHint}>Попробуйте изменить запрос.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <View key={entry.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardHeadText}>
                  <Text style={styles.city}>{entry.localizedCity}</Text>
                  <Text style={styles.country}>{entry.localizedCountry}</Text>
                  <Text style={styles.service}>{entry.service}</Text>
                </View>
                <TouchableOpacity onPress={() => void Linking.openURL(entry.sourceUrl)}>
                  <Text style={styles.source}>Источник ↗</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.phonesRow}>
                {entry.phones.map((phone) => (
                  <TouchableOpacity
                    key={phone}
                    style={styles.btnPhone}
                    onPress={() => void Linking.openURL(`tel:${phone.replace(/[^+\d]/g, '')}`)}
                  >
                    <Text style={styles.btnPhoneText}>📞 {phone}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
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
    note: { color: c.subtext, fontSize: 13, lineHeight: 19 },
    searchInput: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.inputBg,
      color: c.text,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 15,
    },
    list: { gap: 14 },
    card: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 16,
      gap: 12,
    },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
    cardHeadText: { flex: 1, gap: 2 },
    city: { color: c.text, fontSize: 17, fontWeight: '700' },
    country: { color: c.subtext, fontSize: 13 },
    service: { color: c.subtext, fontSize: 13, marginTop: 2 },
    source: { color: c.accent, fontSize: 13, fontWeight: '600' },
    phonesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    btnPhone: {
      borderRadius: 12,
      backgroundColor: c.accent,
      paddingHorizontal: 14,
      paddingVertical: 9,
    },
    btnPhoneText: { color: c.onAccent, fontWeight: '700', fontSize: 13 },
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
  });
