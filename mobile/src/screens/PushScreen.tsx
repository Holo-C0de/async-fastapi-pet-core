import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import MapPicker from './MapPicker';
import {
  disablePushNotifications,
  enableDynamicPush,
  enablePushNotifications,
  enablePushWithLocations,
  isPushEnabled,
  PUSH_POINTS_KEY,
  PUSH_SOURCE_KEY,
  stopDynamicTracking,
  type PushPoint,
  type PushSource,
} from '../lib/push';
import { APP_THEMES, THEME_LABELS, useAppTheme, type Palette } from '../lib/theme';

const MAX_POINTS = 6;

const DYNAMIC_WARNING =
  'Включая режим «Динамика», вы разрешаете приложению постоянно отслеживать ваше местоположение — даже когда приложение закрыто. Ваша последняя геопозиция хранится на сервере и используется только для расчёта расстояния до пропавших питомцев.';

const DYNAMIC_PURPOSE =
  'Это позволит вам вовремя узнать о пропавшем животном рядом с вами: осмотреться, помочь в поиске и сообщить владельцу.';

const DYNAMIC_DISCLAIMER =
  'Отключить отслеживание можно в любой момент на этом экране. FoxTrail не несёт ответственности за точность геоданных и доставку уведомлений, а также за невозможность отслеживания при выключённой геолокации, запрете фонового режима или агрессивной экономии заряда батареи — это ограничения операционной системы, а не приложения.';

const SOURCES: { value: PushSource; label: string }[] = [
  { value: 'auto', label: 'Авто' },
  { value: 'points', label: 'Мои точки' },
  { value: 'dynamic', label: 'Динамика' },
];

const SOURCE_HINTS: Record<PushSource, string> = {
  auto: 'Радар следит за точкой, где вы включили уведомления.',
  points: 'Уведомления приходят, если питомец пропал рядом с любой из выбранных точек (до 6).',
  dynamic: 'Отслеживание работает постоянно — даже когда приложение закрыто. Перед включением запросим разрешение на фоновую геолокацию («Всегда»). Статичные точки при этом удаляются.',
};

async function readPoints(): Promise<PushPoint[]> {
  try {
    const raw = await AsyncStorage.getItem(PUSH_POINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PushPoint[];
    return Array.isArray(parsed)
      ? parsed.filter(
          (p) =>
            typeof p?.latitude === 'number' &&
            typeof p?.longitude === 'number' &&
            Number.isFinite(p.latitude) &&
            Number.isFinite(p.longitude),
        )
      : [];
  } catch {
    return [];
  }
}

async function readSource(): Promise<PushSource> {
  try {
    const stored = await AsyncStorage.getItem(PUSH_SOURCE_KEY);
    return stored === 'points' || stored === 'dynamic' ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

export default function PushScreen({ onBack }: { onBack: () => void }) {
  const { c, theme, setTheme } = useAppTheme();
  const styles = makeStyles(c);

  const [enabled, setEnabled] = useState(false);
  const [source, setSource] = useState<PushSource>('auto');
  const [points, setPoints] = useState<PushPoint[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const prevSourceRef = useRef<PushSource>('auto');

  useEffect(() => {
    void (async () => {
      setEnabled(await isPushEnabled());
      setPoints(await readPoints());
      setSource(await readSource());
    })();
  }, []);

  async function persist() {
    try {
      await AsyncStorage.setItem(PUSH_POINTS_KEY, JSON.stringify(points));
      await AsyncStorage.setItem(PUSH_SOURCE_KEY, source);
    } catch {
      // ignore
    }
  }

  const activate = useCallback(
    async (nextSource: PushSource, nextPoints: PushPoint[]) => {
      setBusy(true);
      setMessage(null);
      try {
        if (nextSource === 'points') {
          if (nextPoints.length === 0) {
            setMessage('Сначала добавьте хотя бы одну точку на карте.');
            setOk(false);
            setEnabled(false);
            return;
          }
          const result = await enablePushWithLocations(nextPoints);
          setMessage(result.message);
          setOk(result.ok);
        } else if (nextSource === 'dynamic') {
          // Перед включением показываем предупреждение с согласием.
          setConsentChecked(false);
          setConfirmOpen(true);
          return;
        } else {
          const result = await enablePushNotifications();
          setMessage(result.message);
          setOk(result.ok);
        }
      } catch (err) {
        setEnabled(false);
        setMessage(err instanceof Error ? err.message : 'Не удалось подключить радар.');
        setOk(false);
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  async function handleToggle() {
    if (enabled) {
      setBusy(true);
      try {
        await disablePushNotifications();
        setEnabled(false);
        setMessage('Уведомления отключены.');
        setOk(true);
      } catch {
        setMessage('Не удалось отключить уведомления.');
        setOk(false);
      } finally {
        setBusy(false);
      }
      return;
    }
    setEnabled(true);
    await persist();
    if (source === 'dynamic') prevSourceRef.current = 'auto';
    await activate(source, points);
  }

  async function confirmDynamic() {
    setConfirmOpen(false);
    setBusy(true);
    setMessage(null);
    try {
      const result = await enableDynamicPush();
      setMessage(result.message);
      setOk(result.ok);
    } catch (err) {
      setEnabled(false);
      setMessage(err instanceof Error ? err.message : 'Не удалось подключить радар.');
      setOk(false);
    } finally {
      setBusy(false);
    }
  }

  async function cancelDynamic() {
    setConfirmOpen(false);
    setSource(prevSourceRef.current);
    try {
      await AsyncStorage.setItem(PUSH_SOURCE_KEY, prevSourceRef.current);
    } catch {
      // ignore
    }
    setEnabled(await isPushEnabled());
  }

  async function handleSource(next: PushSource) {
    if (next !== 'dynamic') await stopDynamicTracking();
    if (next !== source) prevSourceRef.current = source;
    setSource(next);
    await persist();
    if (enabled) await activate(next, points);
  }

  async function handleTogglePoint(point: PushPoint) {
    const exists = points.some((p) => p.latitude === point.latitude && p.longitude === point.longitude);
    const next = exists
      ? points.filter((p) => !(p.latitude === point.latitude && p.longitude === point.longitude))
      : [...points, point].slice(0, MAX_POINTS);
    setPoints(next);
    try {
      await AsyncStorage.setItem(PUSH_POINTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (enabled) {
      if (next.length === 0) {
        await disablePushNotifications();
        setEnabled(false);
        setMessage('Уведомления отключены: не осталось ни одной точки.');
        setOk(true);
        return;
      }
      await activate('points', next);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Уведомления о пропаже питомца</Text>

      <TouchableOpacity
        style={[styles.toggleRow, enabled && styles.toggleRowActive]}
        onPress={() => void handleToggle()}
        disabled={busy}
      >
        <Text style={styles.toggleLabel}>
          {enabled ? 'Уведомления включены' : 'Уведомления выключены'}
        </Text>
        <View style={[styles.toggleKnobWrap, enabled && styles.toggleKnobWrapActive]}>
          <View style={[styles.toggleKnob, enabled && styles.toggleKnobActive]} />
        </View>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Источник местоположения для радара</Text>
      <View style={styles.pillsRow}>
        {SOURCES.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[styles.pill, source === item.value && styles.pillActive]}
            onPress={() => void handleSource(item.value)}
            disabled={busy}
          >
            <Text style={[styles.pillText, source === item.value && styles.pillTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.hint}>{SOURCE_HINTS[source]}</Text>

      {source === 'points' && (
        <View style={styles.pointsBlock}>
          <View style={styles.pointsHeader}>
            <Text style={styles.sectionTitle}>
              Мои точки ({points.length}/{MAX_POINTS})
            </Text>
            <TouchableOpacity
              style={styles.btnAdd}
              onPress={() => setPickerOpen(true)}
              disabled={points.length >= MAX_POINTS || busy}
            >
              <Text style={styles.btnAddText}>+ Добавить</Text>
            </TouchableOpacity>
          </View>
          {points.length === 0 && (
            <Text style={styles.hint}>Добавьте точки на карте — дом, работа, дача.</Text>
          )}
          {points.map((p) => {
            const active = true; // все точки в списке выбраны
            return (
              <TouchableOpacity
                key={`${p.latitude},${p.longitude}`}
                style={[styles.pointRow, active && styles.pointRowActive]}
                onPress={() => void handleTogglePoint(p)}
                disabled={busy}
              >
                <Text style={styles.pointCheck}>{'\u2611'}</Text>
                <Text style={[styles.pointText, active && styles.pointTextActive]}>
                  {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {message !== null && (
        <Text style={[styles.message, ok ? styles.messageOk : styles.messageFail]}>{message}</Text>
      )}

      <TouchableOpacity style={styles.backButton} onPress={onBack}>
        <Text style={styles.backButtonText}>{'\u2190 Назад'}</Text>
      </TouchableOpacity>

      {/* Оформление — темы как на сайте (без новогоднего стиля) */}
      <Text style={styles.sectionTitle}>Оформление</Text>
      <View style={styles.pillsRow}>
        {APP_THEMES.map((th) => (
          <TouchableOpacity
            key={th}
            style={[styles.pill, theme === th && styles.pillActive]}
            onPress={() => setTheme(th)}
          >
            <Text style={[styles.pillText, theme === th && styles.pillTextActive]}>{THEME_LABELS[th]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Modal visible={pickerOpen} animationType="slide" transparent={false}>
        <View style={styles.modalWrap}>
          <Text style={styles.modalTitle}>Выберите точку на карте</Text>
          <MapPicker
            onPick={(lat, lng) => {
              void (async () => {
                const point = { latitude: lat, longitude: lng };
                const exists = points.some(
                  (p) => p.latitude === lat && p.longitude === lng,
                );
                if (!exists && points.length < MAX_POINTS) {
                  const next = [...points, point];
                  setPoints(next);
                  try {
                    await AsyncStorage.setItem(PUSH_POINTS_KEY, JSON.stringify(next));
                  } catch {
                    // ignore
                  }
                }
                setPickerOpen(false);
                if (enabled) await activate('points', exists ? points : [...points, point]);
              })();
            }}
          />
          <TouchableOpacity style={styles.backButton} onPress={() => setPickerOpen(false)}>
            <Text style={styles.backButtonText}>Закрыть</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={confirmOpen} animationType="fade" transparent>
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>⚠️ Постоянное отслеживание геолокации</Text>
            <ScrollView style={styles.confirmScroll}>
              <Text style={styles.confirmText}>{DYNAMIC_WARNING}</Text>
              <Text style={styles.confirmText}>{DYNAMIC_PURPOSE}</Text>
              <Text style={styles.confirmDisclaimer}>{DYNAMIC_DISCLAIMER}</Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.consentRow}
              onPress={() => setConsentChecked((v) => !v)}
              disabled={busy}
            >
              <Text style={[styles.consentBox, consentChecked && styles.consentBoxChecked]}>
                {consentChecked ? '\u2611' : '\u2610'}
              </Text>
              <Text style={styles.consentText}>
                Я согласен с условиями и разрешаю постоянное отслеживание моего местоположения
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnPrimary, (!consentChecked || busy) && styles.btnDisabled]}
              onPress={() => void confirmDynamic()}
              disabled={!consentChecked || busy}
            >
              <Text style={styles.btnPrimaryText}>
                {busy ? 'Подключаем…' : 'Согласен и включаю'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => void cancelDynamic()}
              disabled={busy}
            >
              <Text style={styles.btnCancelText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: c.bg },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: c.text, fontSize: 20, fontWeight: '700', marginBottom: 16 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 14,
  },
  toggleRowActive: { borderColor: 'rgba(225,29,72,0.6)' },
  toggleLabel: { color: '#E2E8F0', fontSize: 14 },
  toggleKnobWrap: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.border,
    padding: 2,
  },
  toggleKnobWrapActive: { backgroundColor: c.accent },
  toggleKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleKnobActive: { alignSelf: 'flex-end' },
  sectionTitle: { color: c.subtext, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 20 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: c.surface,
  },
  pillActive: { backgroundColor: 'rgba(225,29,72,0.15)', borderColor: c.accent },
  pillText: { color: c.subtext, fontSize: 13 },
  pillTextActive: { color: c.accent, fontWeight: '600' },
  hint: { color: c.subtext, fontSize: 12, marginTop: 8, lineHeight: 17 },
  pointsBlock: { marginTop: 8 },
  pointsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btnAdd: {
    borderRadius: 8,
    backgroundColor: 'rgba(225,29,72,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 20,
  },
  btnAddText: { color: c.accent, fontSize: 12, fontWeight: '600' },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
  },
  pointRowActive: { borderColor: 'rgba(225,29,72,0.6)', backgroundColor: 'rgba(225,29,72,0.1)' },
  pointCheck: { color: c.accent, fontSize: 14 },
  pointText: { color: c.subtext, fontSize: 13 },
  pointTextActive: { color: c.accent },
  message: { fontSize: 12, marginTop: 14 },
  messageOk: { color: c.okText },
  messageFail: { color: '#B91C1C' },
  backButton: {
    marginTop: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  backButtonText: { color: c.subtext, fontSize: 14 },
  modalWrap: { flex: 1, backgroundColor: c.bg, padding: 16, paddingTop: 50 },
  modalTitle: { color: c.text, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 18,
  },
  confirmTitle: { color: c.accent, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  confirmScroll: { maxHeight: 260 },
  confirmText: { color: '#E2E8F0', fontSize: 13, lineHeight: 19, marginBottom: 10 },
  confirmDisclaimer: { color: c.subtext, fontSize: 12, lineHeight: 17, marginBottom: 4 },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12, marginBottom: 14 },
  consentBox: { color: c.subtext, fontSize: 18, lineHeight: 22 },
  consentBoxChecked: { color: c.accent },
  consentText: { color: c.subtext, fontSize: 12, lineHeight: 17, flex: 1 },
  btnPrimary: {
    backgroundColor: c.accent,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  btnDisabled: { opacity: 0.4 },
  btnCancel: { paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  btnCancelText: { color: c.subtext, fontSize: 14 },
});
