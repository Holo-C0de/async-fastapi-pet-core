type Locale = 'ru' | 'be' | 'en' | 'de' | 'fr' | 'it' | 'ja';
import type { AnimalControlEntry } from './animalControl';

export interface LocalizedAnimalControlEntry extends AnimalControlEntry {
  localizedCity: string;
  localizedCountry: string;
}

const CITY_LABELS: Record<string, Partial<Record<Locale, string>>> = {
  'moscow-ru': { ru: 'Москва', be: 'Масква', it: 'Mosca', de: 'Moskau', fr: 'Moscou', en: 'Moscow', ja: 'モスクワ' },
  'spb-ru': { ru: 'Санкт-Петербург', be: 'Санкт-Пецярбург', it: 'San Pietroburgo', de: 'Sankt Petersburg', fr: 'Saint-Pétersbourg', en: 'Saint Petersburg', ja: 'サンクトペテルブルク' },
  'kazan-ru': { ru: 'Казань', be: 'Казань', it: 'Kazan', de: 'Kazan', fr: 'Kazan', en: 'Kazan', ja: 'カザン' },
  'yekaterinburg-ru': { ru: 'Екатеринбург', be: 'Екацярынбург', it: 'Ekaterinburg', de: 'Eckaterinburg', fr: 'Ekaterinbourg', en: 'Yekaterinburg', ja: 'エカテリンブルグ' },
  'minsk-by': { ru: 'Минск', be: 'Мінск', it: 'Minsk', de: 'Minsk', fr: 'Minsk', en: 'Minsk', ja: 'ミンスク' },
  'gomel-by': { ru: 'Гомель', be: 'Гомель', it: 'Gomel', de: 'Gomel', fr: 'Gomel', en: 'Gomel', ja: 'ゴメリ' },
  'rome-it': { ru: 'Рим', be: 'Рым', it: 'Roma', de: 'Rom', fr: 'Rome', en: 'Rome', ja: 'ローマ' },
  'milan-it': { ru: 'Милан', be: 'Мілан', it: 'Milano', de: 'Mailand', fr: 'Milan', en: 'Milan', ja: 'ミラノ' },
  'naples-it': { ru: 'Неаполь', be: 'Неапаль', it: 'Napoli', de: 'Neapel', fr: 'Naples', en: 'Naples', ja: 'ナポリ' },
  'turin-it': { ru: 'Турин', be: 'Турын', it: 'Torino', de: 'Turin', fr: 'Turin', en: 'Turin', ja: 'トリノ' },
  'berlin-de': { ru: 'Берлин', be: 'Берлін', it: 'Berlino', de: 'Berlin', fr: 'Berlin', en: 'Berlin', ja: 'ベルリン' },
  'hamburg-de': { ru: 'Гамбург', be: 'Гамбург', it: 'Amburgo', de: 'Hamburg', fr: 'Hambourg', en: 'Hamburg', ja: 'ハンブルク' },
  'marseille-fr': { ru: 'Марсель', be: 'Марсель', it: 'Marsiglia', de: 'Marseille', fr: 'Marseille', en: 'Marseille', ja: 'マルセイユ' },
  'lyon-fr': { ru: 'Лион', be: 'Лён', it: 'Lione', de: 'Lyon', fr: 'Lyon', en: 'Lyon', ja: 'リヨン' },
  'new-york-en': { ru: 'Нью-Йорк', be: 'Нью-Ёрк', it: 'New York', de: 'New York', fr: 'New York', en: 'New York', ja: 'ニューヨーク' },
  'los-angeles-en': { ru: 'Лос-Анджелес', be: 'Лос-Анджэлос', it: 'Los Angeles', de: 'Los Angeles', fr: 'Los Angeles', en: 'Los Angeles', ja: 'ロサンゼルス' },
  'houston-en': { ru: 'Хьюстон', be: 'Х’юстан', it: 'Houston', de: 'Houston', fr: 'Houston', en: 'Houston', ja: 'ヒューストン' },
  'london-en': { ru: 'Лондон', be: 'Лондон', it: 'Londra', de: 'London', fr: 'Londres', en: 'London', ja: 'ロンドン' },
  'birmingham-en': { ru: 'Бирмингем', be: 'Бірмінгем', it: 'Birmingham', de: 'Birmingham', fr: 'Birmingham', en: 'Birmingham', ja: 'バーミンガム' },
  'manchester-en': { ru: 'Манчестер', be: 'Манчэстэр', it: 'Manchester', de: 'Manchester', fr: 'Manchester', en: 'Manchester', ja: 'マンチェスター' },
  'tokyo-ja': { ru: 'Токио', be: 'Токіа', it: 'Tokyo', de: 'Tokio', fr: 'Tokyo', en: 'Tokyo', ja: '東京' },
  'yokohama-ja': { ru: 'Иокогама', be: 'Іакагама', it: 'Yokohama', de: 'Yokohama', fr: 'Yokohama', en: 'Yokohama', ja: '横浜' },
  'nagoya-ja': { ru: 'Нагоя', be: 'Нагоя', it: 'Nagoya', de: 'Nagoya', fr: 'Nagoya', en: 'Nagoya', ja: '名古屋' },
  'osaka-ja': { ru: 'Осака', be: 'Осака', it: 'Osaka', de: 'Osaka', fr: 'Osaka', en: 'Osaka', ja: '大阪' },
};

const COUNTRY_LABELS: Record<string, Partial<Record<Locale, string>>> = {
  Россия: { ru: 'Россия', be: 'Расія', it: 'Russia', de: 'Russland', fr: 'Russie', en: 'Russia', ja: 'ロシア' },
  Беларусь: { ru: 'Беларусь', be: 'Беларусь', it: 'Bielorussia', de: 'Belarus', fr: 'Biélorussie', en: 'Belarus', ja: 'ベラルーシ' },
  Италия: { ru: 'Италия', be: 'Італія', it: 'Italia', de: 'Italien', fr: 'Italie', en: 'Italy', ja: 'イタリア' },
  Германия: { ru: 'Германия', be: 'Германія', it: 'Germania', de: 'Deutschland', fr: 'Allemagne', en: 'Germany', ja: 'ドイツ' },
  Франция: { ru: 'Франция', be: 'Францыя', it: 'Francia', de: 'Frankreich', fr: 'France', en: 'France', ja: 'フランス' },
  США: { ru: 'США', be: 'ЗША', it: 'Stati Uniti', de: 'USA', fr: 'États-Unis', en: 'USA', ja: 'アメリカ' },
  Великобритания: { ru: 'Великобритания', be: 'Вялікабрытанія', it: 'Regno Unito', de: 'Vereinigtes Königreich', fr: 'Royaume-Uni', en: 'United Kingdom', ja: 'イギリス' },
  Япония: { ru: 'Япония', be: 'Японія', it: 'Giappone', de: 'Japan', fr: 'Japon', en: 'Japan', ja: '日本' },
};

export function localizeAnimalControlEntry(entry: AnimalControlEntry, locale: Locale): LocalizedAnimalControlEntry {
  return {
    ...entry,
    localizedCity: CITY_LABELS[entry.id]?.[locale] ?? entry.city,
    localizedCountry: COUNTRY_LABELS[entry.country]?.[locale] ?? entry.country,
  };
}
