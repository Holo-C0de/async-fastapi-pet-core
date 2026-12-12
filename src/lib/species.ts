// src/lib/species.ts

// Перевод видов с английского на русский. Всё, чего нет в карте,
// выводится как есть с заглавной буквы: никаких хардкодов в фильтрах.
const SPECIES_RU: Record<string, string> = {
  fox: 'Лиса',
  fennec: 'Фенек',
  dog: 'Собака',
  cat: 'Кошка',
  bird: 'Птица',
  parrot: 'Попугай',
  rabbit: 'Кролик',
  hare: 'Заяц',
  hamster: 'Хомяк',
  guinea_pig: 'Морская свинка',
  ferret: 'Хорёк',
  turtle: 'Черепаха',
  snake: 'Змея',
  reptile: 'Рептилия',
  other: 'Другое',
};

export function speciesLabel(raw: string): string {
  const key = raw.trim().toLowerCase();
  return SPECIES_RU[key] ?? raw.charAt(0).toUpperCase() + raw.slice(1);
}

export interface TimeFilter {
  value: 'all' | 'hour' | 'day' | 'week' | 'month';
  label: string;
}

export const TIME_FILTERS: TimeFilter[] = [
  { value: 'all', label: 'За все время' },
  { value: 'hour', label: 'За час' },
  { value: 'day', label: 'За сегодня' },
  { value: 'week', label: 'За неделю' },
  { value: 'month', label: 'За месяц' },
];

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}