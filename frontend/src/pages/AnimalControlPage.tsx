import { useMemo, useState } from 'react';
import { useI18n } from '../lib/I18nProvider';
import { ANIMAL_CONTROL_ENTRIES } from '../data/animalControl';
import { localizeAnimalControlEntry } from '../data/animalControlTranslations';

export default function AnimalControlPage() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');

  const localizedEntries = useMemo(
    () => ANIMAL_CONTROL_ENTRIES.map((entry) => localizeAnimalControlEntry(entry, locale)),
    [locale],
  );

  const filteredEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return localizedEntries
      .filter((entry) => {
        if (!normalizedQuery) return true;
        return [
          entry.localizedCity,
          entry.localizedCountry,
          entry.city,
          entry.country,
          entry.service,
          ...entry.phones,
        ].some((value) => value.toLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => a.localizedCity.localeCompare(b.localizedCity, locale));
  }, [localizedEntries, query, locale]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white">{t('animalControl.title')}</h1>
      <p className="mt-3 text-sm text-zinc-400">{t('animalControl.note')}</p>

      <label className="label mt-6" htmlFor="animal-control-search">{t('animalControl.searchLabel')}</label>
      <input
        id="animal-control-search"
        className="input"
        type="search"
        autoComplete="off"
        placeholder={t('animalControl.searchPlaceholder')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {filteredEntries.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-zinc-400">
          {t('animalControl.empty')}
        </p>
      ) : (
        <div className="mt-6 grid gap-4">
          {filteredEntries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-zinc-800 bg-[#1C212B] p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white">{entry.localizedCity}</h2>
                  <p className="mt-1 text-sm text-zinc-400">{entry.localizedCountry}</p>
                  <p className="mt-1 text-sm text-zinc-400">
                    {t('animalControl.service')}: {entry.service}
                  </p>
                </div>
                <a
                  href={entry.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-amber-400 hover:text-amber-300"
                >
                  {t('animalControl.source')}
                </a>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {entry.phones.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                    className="btn-primary px-4 py-2 text-sm"
                  >
                    {phone}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
