import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import PetCard from '../components/PetCard';
import PetsMap from '../components/PetsMap';
import { api, PetFilters } from '../lib/api';
import { Pet } from '../types';

type StatusFilter = 'all' | 'lost' | 'found';
type FeedMode = 'list' | 'map';

const TIME_OPTIONS: { value: PetFilters['time_filter']; label: string }[] = [
  { value: undefined, label: 'За все время' },
  { value: 'hour', label: 'За час' },
  { value: 'day', label: 'За сегодня' },
  { value: 'week', label: 'За неделю' },
  { value: 'month', label: 'За месяц' },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'lost', label: 'Пропал' },
  { value: 'found', label: 'Найден' },
];

interface HomeScreenProps {
  onOpenPet: (pet: Pet) => void;
  onOpenCreate: () => void;
  onOpenFirstAid: () => void;
  onOpenPush: () => void;
}

export default function HomeScreen({ onOpenPet, onOpenCreate, onOpenFirstAid, onOpenPush }: HomeScreenProps) {
  const [pets, setPets] = useState<Pet[]>([]);
  const [speciesList, setSpeciesList] = useState<string[]>([]);
  const [activeSpecies, setActiveSpecies] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [timeFilter, setTimeFilter] = useState<PetFilters['time_filter']>(undefined);
  const [search, setSearch] = useState('');
  const [feedMode, setFeedMode] = useState<FeedMode>('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ found_count: number; active_count: number; active_radars: number } | null>(null);

  useEffect(() => {
    void api.getSpecies().then(setSpeciesList);
    void api
      .getStats()
      .then(setStats)
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPets({
        species: activeSpecies ?? undefined,
        time_filter: timeFilter,
        report_type: statusFilter === 'all' ? undefined : statusFilter,
      });
      setPets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить объявления');
    } finally {
      setLoading(false);
    }
  }, [activeSpecies, timeFilter, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const visiblePets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter((p) =>
      [p.name ?? '', p.street ?? '', p.comment ?? ''].some((field) => field.toLowerCase().includes(q)),
    );
  }, [pets, search]);

  const hasMapPets = useMemo(
    () => visiblePets.some((p) => p.latitude !== null && p.longitude !== null),
    [visiblePets],
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#f97316" />}
    >
      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <View style={styles.pulseDot}>
            <View style={styles.pulseDotInner} />
          </View>
          <Text style={styles.heroBadgeText}>Быстрый поиск и спасение питомцев</Text>
        </View>

        <Text style={styles.heroTitle}>
          Потерялся питомец?{'\n'}
          <Text style={styles.heroTitleAccent}>Мы поможем найти.</Text>
        </Text>

        <Text style={styles.heroSubtitle}>
          Народные объявления и гео-оповещения для поиска любых животных — от кошек и собак до
          экзотических лис. Экспертные инструкции по безопасной поимке и первой помощи.
        </Text>

        <View style={styles.heroButtons}>
          <TouchableOpacity style={styles.btnPrimary} onPress={onOpenCreate}>
            <Text style={styles.btnPrimaryText}>🚨 Пропал питомец</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnGhost} onPress={onOpenFirstAid}>
            <Text style={styles.btnGhostText}>🏠 Я нашёл питомца</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnDanger} onPress={onOpenFirstAid}>
            <Text style={styles.btnDangerText}>➕ Первая помощь животному</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnGhost}
            onPress={() => void Linking.openURL('https://yandex.ru/maps/?text=ветклиника рядом')}
          >
            <Text style={styles.btnGhostText}>📍 Карта ветклиник</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterCard}>
        <View>
          <Text style={styles.filterLabel}>ВИД ЖИВОТНОГО</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
            <TouchableOpacity
              style={[styles.pill, activeSpecies === null && styles.pillActive]}
              onPress={() => setActiveSpecies(null)}
            >
              <Text style={[styles.pillText, activeSpecies === null && styles.pillTextActive]}>Все</Text>
            </TouchableOpacity>
            {speciesList.map((sp) => (
              <TouchableOpacity
                key={sp}
                style={[styles.pill, activeSpecies === sp && styles.pillActive]}
                onPress={() => setActiveSpecies(sp)}
              >
                <Text style={[styles.pillText, activeSpecies === sp && styles.pillTextActive]}>{sp}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filterGrid}>
          <View>
            <Text style={styles.filterLabel}>СТАТУС</Text>
            <View style={styles.pillRow}>
              {STATUS_OPTIONS.map((sf) => (
                <TouchableOpacity
                  key={sf.value}
                  style={[styles.pill, statusFilter === sf.value && styles.pillActive]}
                  onPress={() => setStatusFilter(sf.value)}
                >
                  <Text style={[styles.pillText, statusFilter === sf.value && styles.pillTextActive]}>
                    {sf.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View>
            <Text style={styles.filterLabel}>ВРЕМЯ ПУБЛИКАЦИИ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
              {TIME_OPTIONS.map((tf) => (
                <TouchableOpacity
                  key={tf.label}
                  style={[styles.pill, timeFilter === tf.value && styles.pillActive]}
                  onPress={() => setTimeFilter(tf.value)}
                >
                  <Text style={[styles.pillText, timeFilter === tf.value && styles.pillTextActive]}>
                    {tf.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        <View>
          <Text style={styles.filterLabel}>СПЕЦИАЛЬНЫЕ ПРИМЕТЫ</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="рыжий, ошейник..."
            placeholderTextColor="#71717a"
          />
        </View>

        <View>
          <Text style={styles.filterLabel}>ОТОБРАЖЕНИЕ</Text>
          <View style={styles.modeToggle}>
            {(['list', 'map'] as FeedMode[]).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[styles.modeButton, feedMode === mode && styles.modeButtonActive]}
                onPress={() => setFeedMode(mode)}
              >
                <Text style={[styles.modeButtonText, feedMode === mode && styles.modeButtonTextActive]}>
                  {mode === 'list' ? 'Лента' : 'На карте'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {stats !== null && (
        <View style={styles.statsRow}>
          <Text style={styles.statsItem}>
            Найдено: <Text style={styles.statsValue}>{stats.found_count}</Text>
          </Text>
          <Text style={styles.statsItem}>
            В поиске: <Text style={styles.statsValue}>{stats.active_count}</Text>
          </Text>
          <Text style={styles.statsItem}>
            Радаров: <Text style={styles.statsValue}>{stats.active_radars}</Text>
          </Text>
        </View>
      )}

      <View style={styles.radarCard}>
        <View style={styles.radarIconWrap}>
          <View style={styles.radarRing} />
          <Text style={styles.radarIcon}>🔔</Text>
        </View>
        <Text style={styles.radarText}>
          Часто гуляете в этом районе? <Text style={styles.radarHint}>Подключите уведомления.</Text>
        </Text>
        <TouchableOpacity style={styles.btnPrimarySmall} onPress={onOpenPush}>
          <Text style={styles.btnPrimarySmallText}>Настроить радар</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.feed}>
        {feedMode === 'map' ? (
          hasMapPets ? (
            <PetsMap pets={visiblePets} onOpenPet={onOpenPet} />
          ) : (
            <View style={styles.mapPlaceholder}>
              <Text style={styles.mapTitle}>Карта района</Text>
              <Text style={styles.mapHint}>
                Здесь объявления лягут на карту. Пока переключитесь обратно на «Ленту».
              </Text>
            </View>
          )
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator color="#f97316" size="large" />
          </View>
        ) : error !== null ? (
          <View style={styles.alertError}>
            <Text style={styles.alertErrorText}>{error}</Text>
          </View>
        ) : visiblePets.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Объявлений не нашлось</Text>
            <Text style={styles.emptyHint}>Попробуйте изменить фильтры.</Text>
          </View>
        ) : (
          <FlatList
            data={visiblePets}
            keyExtractor={(item) => String(item.id)}
            scrollEnabled={false}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => <PetCard pet={item} onOpen={onOpenPet} />}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c' },
  content: { padding: 16, paddingBottom: 32, gap: 16 },

  hero: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(39,48,63,0.6)',
    backgroundColor: '#1c212b',
    padding: 20,
    gap: 12,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    backgroundColor: 'rgba(245,158,11,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(251,191,36,0.4)' },
  pulseDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#f59e0b' },
  heroBadgeText: { color: '#fcd34d', fontSize: 12, fontWeight: '600' },
  heroTitle: { color: '#ffffff', fontSize: 28, fontWeight: '800', lineHeight: 34 },
  heroTitleAccent: { color: '#fb923c' },
  heroSubtitle: { color: '#d4d4d8', fontSize: 15, lineHeight: 22 },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  btnPrimary: {
    borderRadius: 12,
    backgroundColor: '#f97316',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnPrimaryText: { color: '#12151c', fontWeight: '700', fontSize: 15 },
  btnGhost: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnGhostText: { color: '#e4e4e7', fontWeight: '600', fontSize: 15 },
  btnDanger: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.4)',
    backgroundColor: 'rgba(244,63,94,0.1)',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnDangerText: { color: '#fda4af', fontWeight: '600', fontSize: 15 },

  filterCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 16,
    gap: 16,
  },
  filterGrid: { gap: 16 },
  filterLabel: { color: '#8E96A4', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  pillActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  pillText: { color: '#d4d4d8', fontSize: 13 },
  pillTextActive: { color: '#12151c', fontWeight: '700' },
  searchInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    backgroundColor: '#12151c',
    color: '#fafafa',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  modeToggle: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 4,
  },
  modeButton: { borderRadius: 9, paddingHorizontal: 16, paddingVertical: 7 },
  modeButtonActive: {
    backgroundColor: '#f97316',
  },
  modeButtonText: { color: '#d4d4d8', fontSize: 14, fontWeight: '600' },
  modeButtonTextActive: { color: '#ffffff' },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1C212B',
    borderWidth: 1,
    borderColor: '#272E3B',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  statsItem: { color: '#8E96A4', fontSize: 12, fontWeight: '600' },
  statsValue: { color: '#fdba74', fontWeight: '700' },
  radarCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27303f',
    backgroundColor: '#1c212b',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radarIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245,158,11,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
  },
  radarIcon: { fontSize: 18 },
  radarText: { flex: 1, color: '#e4e4e7', fontSize: 13, lineHeight: 19 },
  radarHint: { color: '#a1a1aa' },
  btnPrimarySmall: {
    borderRadius: 12,
    backgroundColor: '#f97316',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  btnPrimarySmallText: { color: '#12151c', fontWeight: '700', fontSize: 14 },
  radarMessage: { marginTop: -8, fontSize: 12 },
  radarOk: { color: '#4ade80' },
  radarFail: { color: '#f87171' },

  feed: { gap: 12 },
  list: { gap: 14 },
  center: { paddingVertical: 40, alignItems: 'center' },
  mapPlaceholder: {
    minHeight: 280,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27303f',
    backgroundColor: '#1c212b',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  mapTitle: { color: '#e4e4e7', fontSize: 17, fontWeight: '600' },
  mapHint: { color: '#a1a1aa', fontSize: 13, textAlign: 'center', marginTop: 6, maxWidth: 320 },
  alertError: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    backgroundColor: 'rgba(239,68,68,0.12)',
    padding: 14,
  },
  alertErrorText: { color: '#f87171', fontSize: 14 },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#27303f',
    paddingVertical: 56,
    alignItems: 'center',
  },
  emptyTitle: { color: '#d4d4d8', fontSize: 17, fontWeight: '600' },
  emptyHint: { color: '#a1a1aa', fontSize: 14, marginTop: 6 },
});
