import { localeTag, speciesLabel as translateSpecies, type Locale, type TranslationKey } from './i18n';

export function speciesLabel(raw: string, locale: Locale): string {
  return translateSpecies(raw, locale);
}

export interface TimeFilter {
  value: 'all' | 'hour' | 'day' | 'week' | 'month';
  key: TranslationKey;
}

export const TIME_FILTERS: TimeFilter[] = [
  { value: 'all', key: 'filters.timeAll' },
  { value: 'hour', key: 'filters.timeHour' },
  { value: 'day', key: 'filters.timeDay' },
  { value: 'week', key: 'filters.timeWeek' },
  { value: 'month', key: 'filters.timeMonth' },
];

export function formatDateTime(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(localeTag(locale), {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}
