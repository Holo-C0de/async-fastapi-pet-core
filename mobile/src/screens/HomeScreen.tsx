import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#E11D48" />}
    >
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.mascotFrame}>
            <Image source={require('../../assets/puppy-santa.png')} style={styles.mascotImage} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeStar}>✦</Text>
              <Text style={styles.heroBadgeText}>Быстрый поиск и спасение питомцев</Text>
            </View>
            <Text style={styles.heroTitle}>
              Потерялся питомец?{'\n'}
              <Text style={styles.heroTitleAccent}>Мы поможем найти.</Text>
            </Text>
          </View>
        </View>

        <Text style={styles.heroSubtitle}>
          Быстрое размещение объявлений о пропаже и гео-оповещения, чтобы каждый питомец встретил Новый год
          дома.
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
            placeholderTextColor="#64748B"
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
            <ActivityIndicator color="#E11D48" size="large" />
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
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32, gap: 16 },

  hero: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    padding: 20,
    gap: 12,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroTopText: { flex: 1, gap: 10 },
  mascotFrame: {
    width: 116,
    height: 116,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  mascotImage: { width: '100%', height: '100%' },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  heroBadgeStar: { color: '#B45309', fontSize: 11 },
  heroBadgeText: { color: '#B45309', fontSize: 12, fontWeight: '600' },
  heroTitle: { color: '#0F172A', fontSize: 24, fontWeight: '800', lineHeight: 30 },
  heroTitleAccent: { color: '#E11D48' },
  heroSubtitle: { color: '#334155', fontSize: 15, lineHeight: 22 },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  btnPrimary: {
    borderRadius: 12,
    backgroundColor: '#E11D48',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnPrimaryText: { color: '#F8FAFC', fontWeight: '700', fontSize: 15 },
  btnGhost: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnGhostText: { color: '#1E293B', fontWeight: '600', fontSize: 15 },
  btnDanger: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(225,29,72,0.35)',
    backgroundColor: 'rgba(225,29,72,0.08)',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  btnDangerText: { color: '#E11D48', fontWeight: '600', fontSize: 15 },

  filterCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.04)',
    backgroundColor: 'rgba(15,23,42,0.03)',
    padding: 16,
    gap: 16,
  },
  filterGrid: { gap: 16 },
  filterLabel: { color: '#64748B', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  pillActive: { backgroundColor: '#E11D48', borderColor: '#E11D48' },
  pillText: { color: '#334155', fontSize: 13 },
  pillTextActive: { color: '#F8FAFC', fontWeight: '700' },
  searchInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  modeToggle: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.06)',
    backgroundColor: 'rgba(15,23,42,0.04)',
    padding: 4,
  },
  modeButton: { borderRadius: 9, paddingHorizontal: 16, paddingVertical: 7 },
  modeButtonActive: {
    backgroundColor: '#E11D48',
  },
  modeButtonText: { color: '#334155', fontSize: 14, fontWeight: '600' },
  modeButtonTextActive: { color: '#ffffff' },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  statsItem: { color: '#64748B', fontSize: 12, fontWeight: '600' },
  statsValue: { color: '#E11D48', fontWeight: '700' },
  radarCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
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
  radarText: { flex: 1, color: '#E2E8F0', fontSize: 13, lineHeight: 19 },
  radarHint: { color: '#64748B' },
  btnPrimarySmall: {
    borderRadius: 12,
    backgroundColor: '#E11D48',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  btnPrimarySmallText: { color: '#F8FAFC', fontWeight: '700', fontSize: 14 },
  radarMessage: { marginTop: -8, fontSize: 12 },
  radarOk: { color: '#15803D' },
  radarFail: { color: '#B91C1C' },

  feed: { gap: 12 },
  list: { gap: 14 },
  center: { paddingVertical: 40, alignItems: 'center' },
  mapPlaceholder: {
    minHeight: 280,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  mapTitle: { color: '#E2E8F0', fontSize: 17, fontWeight: '600' },
  mapHint: { color: '#64748B', fontSize: 13, textAlign: 'center', marginTop: 6, maxWidth: 320 },
  alertError: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(225,29,72,0.4)',
    backgroundColor: 'rgba(225,29,72,0.12)',
    padding: 14,
  },
  alertErrorText: { color: '#B91C1C', fontSize: 14 },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F1F5F9',
    paddingVertical: 56,
    alignItems: 'center',
  },
  emptyTitle: { color: '#334155', fontSize: 17, fontWeight: '600' },
  emptyHint: { color: '#64748B', fontSize: 14, marginTop: 6 },
});
