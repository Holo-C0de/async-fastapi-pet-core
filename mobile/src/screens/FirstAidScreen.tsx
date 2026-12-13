import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ALL_GUIDES, GROUP_ORDER, GUIDES_BY_GROUP } from '../firstAid';
import { AidScenario, GuideGroup } from '../firstAid/types';

const GROUP_TITLES: Record<GuideGroup, string> = {
  pets: 'Домашние',
  farm: 'Сельскохозяйственные',
  wild: 'Дикие (с осторожностью)',
};

export default function FirstAidScreen() {
  const [selectedId, setSelectedId] = useState<string>(ALL_GUIDES[0]?.id ?? 'dog');
  const guide = ALL_GUIDES.find((item) => item.id === selectedId);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Первая помощь животным</Text>
      <Text style={styles.subtitle}>
        Инструкция не заменяет ветеринарного врача. В опасной ситуации — сначала звонок в клинику.
      </Text>

      {GROUP_ORDER.map((group) => (
        <View key={group} style={styles.group}>
          <Text style={styles.groupTitle}>{GROUP_TITLES[group]}</Text>
          <View style={styles.chipsRow}>
            {GUIDES_BY_GROUP[group].map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.chip, selectedId === item.id && styles.chipActive]}
                onPress={() => setSelectedId(item.id)}
              >
                <Text style={[styles.chipText, selectedId === item.id && styles.chipTextActive]}>
                  {SPECIES_TITLES[item.id] ?? item.id}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      {guide?.scenarios.map((scenario: AidScenario) => (
        <View key={scenario.kind + scenario.title} style={styles.scenarioCard}>
          <Text style={styles.scenarioTitle}>{scenario.title}</Text>
          <Text style={styles.sectionTitle}>Что делать</Text>
          {scenario.dos.map((line, index) => (
            <Text key={`do-${index}`} style={styles.doLine}>
              • {line.replace(/\*\*/g, '')}
            </Text>
          ))}
          <Text style={[styles.sectionTitle, styles.dontTitle]}>Категорически нельзя</Text>
          {scenario.donts.map((line, index) => (
            <Text key={`dont-${index}`} style={styles.dontLine}>
              ✕ {line.replace(/\*\*/g, '')}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

// Короткие названия видов для чипов.
const SPECIES_TITLES: Record<string, string> = {
  dog: 'Собака', cat: 'Кошка', bird: 'Птица', rodent: 'Грызун', reptile: 'Рептилия',
  rabbit: 'Кролик', hamster: 'Хомяк', guinea_pig: 'Морская свинка', chinchilla: 'Шиншилла',
  ferret: 'Хорёк', turtle: 'Черепаха', parrot: 'Попугай', canary: 'Канарейка', pigeon: 'Голубь',
  horse: 'Лошадь', cow: 'Корова', sheep: 'Овца', goat: 'Коза', pig: 'Свинья',
  fox: 'Лиса', squirrel: 'Белка', hedgehog: 'Ёж', bat: 'Летучая мышь', deer: 'Олень',
  roe_deer: 'Косуля',
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  title: { color: '#fafafa', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#fbbf24', fontSize: 13, lineHeight: 19 },
  group: { marginTop: 6 },
  groupTitle: { color: '#a1a1aa', fontSize: 13, fontWeight: '700', marginBottom: 6 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  chipActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  chipText: { color: '#d4d4d8', fontSize: 13 },
  chipTextActive: { color: '#12151c', fontWeight: '700' },
  scenarioCard: {
    backgroundColor: '#1c212b',
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
    gap: 4,
  },
  scenarioTitle: { color: '#fafafa', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  sectionTitle: { color: '#4ade80', fontSize: 13, fontWeight: '700', marginTop: 6 },
  dontTitle: { color: '#f87171' },
  doLine: { color: '#d4d4d8', fontSize: 13.5, lineHeight: 20 },
  dontLine: { color: '#fca5a5', fontSize: 13.5, lineHeight: 20 },
});
