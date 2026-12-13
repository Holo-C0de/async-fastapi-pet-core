import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '../lib/api';
import { Pet } from '../types';

interface HomeScreenProps {
  onOpenPet: (pet: Pet) => void;
}

export default function HomeScreen({ onOpenPet }: HomeScreenProps) {
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api.getPets();
      setPets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить объявления');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#f97316" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      <FlatList
        data={pets}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={!loading} onRefresh={load} tintColor="#f97316" />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Пока нет активных объявлений. Нажмите «+», чтобы создать первое.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onOpenPet(item)}>
            {item.photo_url ? (
              <Image source={{ uri: item.photo_url }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]}>
                <Text style={styles.photoPlaceholderText}>🐾</Text>
              </View>
            )}
            <View style={styles.cardBody}>
              <View style={styles.cardHeader}>
                <Text style={styles.petName} numberOfLines={1}>
                  {item.name ?? 'Без имени'}
                </Text>
                <Text style={item.report_type === 'found' ? styles.badgeFound : styles.badgeLost}>
                  {item.report_type === 'found' ? 'Найден' : 'Потерялся'}
                </Text>
              </View>
              <Text style={styles.species}>{item.species}</Text>
              <Text style={styles.street} numberOfLines={2}>
                {item.street}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c' },
  center: { flex: 1, backgroundColor: '#12151c', alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 12 },
  errorBox: { margin: 16, padding: 12, borderRadius: 12, backgroundColor: '#7f1d1d' },
  errorText: { color: '#fecaca' },
  empty: { color: '#a1a1aa', textAlign: 'center', marginTop: 48, paddingHorizontal: 24 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#1c212b',
    borderRadius: 16,
    overflow: 'hidden',
  },
  photo: { width: 110, height: 110 },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#27303f' },
  photoPlaceholderText: { fontSize: 36 },
  cardBody: { flex: 1, padding: 12, gap: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  petName: { color: '#fafafa', fontSize: 17, fontWeight: '700', flexShrink: 1 },
  badgeLost: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(245,158,11,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  badgeFound: {
    color: '#4ade80',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(74,222,128,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  species: { color: '#d4d4d8', fontSize: 13 },
  street: { color: '#a1a1aa', fontSize: 13 },
});
