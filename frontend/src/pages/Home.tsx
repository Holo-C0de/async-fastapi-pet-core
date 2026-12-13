import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api } from '../api';
import HeroFox from '../components/HeroFox';
import PetCard from '../components/PetCard';
import PetsMap from '../components/PetsMap';
import { useI18n } from '../lib/I18nProvider';
import { speciesLabel, TIME_FILTERS } from '../lib/species';
import type { TranslationKey } from '../lib/i18n';
import { enablePushNotifications, type PushCoords } from '../push';
import LocationPickerModal from '../components/LocationPickerModal';
import type { Pet, Stats } from '../types';

type TimeFilterValue = (typeof TIME_FILTERS)[number]['value'];
type StatusFilter = 'all' | 'lost' | 'found';
type FeedMode = 'list' | 'map';

const STATUS_FILTERS: { value: StatusFilter; key: TranslationKey }[] = [
  { value: 'all', key: 'filters.all' },
  { value: 'lost', key: 'filters.lost' },
  { value: 'found', key: 'filters.found' },
];

function PetCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#1C212B]">
      <div className="aspect-video animate-pulse bg-[#232936]" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-[#232936]" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-[#232936]" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#232936]" />
        <div className="flex gap-2 pt-2">
          <div className="h-9 flex-1 animate-pulse rounded-xl bg-[#232936]" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[#232936]" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { t, locale } = useI18n();
  const [speciesList, setSpeciesList] = useState<string[]>([]);
  const [activeSpecies, setActiveSpecies] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<TimeFilterValue>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [feedMode, setFeedMode] = useState<FeedMode>('list');
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [radarLoading, setRadarLoading] = useState(false);
  const [radarMessage, setRadarMessage] = useState<string | null>(null);
  const [radarOk, setRadarOk] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.getStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.getSpecies()
      .then((list) => {
        if (!cancelled) setSpeciesList(list);
      })
      .catch(() => {
        if (!cancelled) setSpeciesList([]);
      });
    return () => { cancelled = true; };
  }, []);

  const loadPets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPets({
        species: activeSpecies ?? undefined,
        time_filter: timeFilter === 'all' ? undefined : timeFilter,
        status: 'active',
        report_type: statusFilter === 'all' ? undefined : statusFilter,
      });
      setPets(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('feed.loadError'));
    } finally {
      setLoading(false);
    }
  }, [activeSpecies, timeFilter, statusFilter, t]);

  useEffect(() => { void loadPets(); }, [loadPets]);

  const visiblePets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter((p) =>
      [p.name ?? '', p.street, p.comment ?? ''].some((field) =>
        field.toLowerCase().includes(q)
      )
    );
  }, [pets, search]);

  const hasMapPets = useMemo(
    () => visiblePets.some((p) => p.latitude !== null && p.longitude !== null),
    [visiblePets]
  );

  async function handleRadar() {
    setRadarLoading(true);
    setRadarMessage(null);
    try {
      setRadarMessage(t((await enablePushNotifications()) as TranslationKey));
      setRadarOk(true);
    } catch (err) {
      if (err instanceof Error && err.message === 'push.locationNeeded') {
        setMapPickerOpen(true);
        return;
      }
      setRadarMessage(t((err instanceof Error ? err.message : 'radar.error') as TranslationKey));
      setRadarOk(false);
    } finally {
      setRadarLoading(false);
    }
  }

  async function handleLocationPicked(latitude: number, longitude: number) {
    setMapPickerOpen(false);
    setRadarLoading(true);
    setRadarMessage(null);
    try {
      setRadarMessage(t((await enablePushNotifications({ latitude, longitude } as PushCoords)) as TranslationKey));
      setRadarOk(true);
    } catch (err) {
      setRadarMessage(t((err instanceof Error ? err.message : 'radar.error') as TranslationKey));
      setRadarOk(false);
    } finally {
      setRadarLoading(false);
    }
  }

  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800/60">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 md:py-12">
          <div className="animate-fade-up min-w-0 flex-1">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500"></span>
              </span>
              {t('hero.badge')}
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t('hero.title')} <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-amber-400 to-orange-600 bg-clip-text text-transparent">
                {t('hero.titleAccent')}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-zinc-300 sm:text-lg">
              {t('hero.subtitle')}
            </p>

            {/* КНОПКИ */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/create?type=lost" className="btn-primary">
                {t('hero.lostPet')}
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-first-aid', { detail: { mode: 'stray' } }))}
                className="btn-ghost"
              >
                {t('hero.foundPet')}
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-first-aid', { detail: { mode: 'emergency' } }))}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-2.5 font-semibold text-rose-300 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-500/20 active:translate-y-0 active:scale-95"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 3h4V5h-4v1zm1 5v2H9v2h2v2h2v-2h2v-2h-2v-2h-2z" /></svg>
                {t('hero.firstAidAnimal')}
              </button>

              <a
                href="https://yandex.ru/maps/?text=ветклиника%20рядом"
                target="_blank"
                rel="noreferrer"
                className="btn-ghost flex items-center gap-2"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                {t('hero.vetMap')}
              </a>
            </div>
          </div>

          <div className="relative hidden shrink-0 self-center md:block">
            <div className="absolute inset-0 scale-125 rounded-full bg-amber-500/15 blur-3xl" />
            <HeroFox className="relative w-56 animate-float-3d lg:w-72" />
          </div>
        </div>
      </section>

      {/* ЖИВАЯ СТАТИСТИКА */}
      {stats && (
        <div className="-mt-3 mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#1C212B] px-3.5 py-1.5 text-xs text-zinc-300">
            {t('stats.found')}: <b className="text-amber-400">{stats.found_count}</b>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#1C212B] px-3.5 py-1.5 text-xs text-zinc-300">
            {t('stats.active')}: <b className="text-amber-400">{stats.active_count}</b>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#1C212B] px-3.5 py-1.5 text-xs text-zinc-300">
            {t('stats.radars')}: <b className="text-amber-400">{stats.active_radars}</b>
          </span>
        </div>
      )}

      {/* ФИЛЬТРЫ */}
      <section id="pets" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="glass animate-fade-up mt-6 rounded-2xl p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('filters.species')}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setActiveSpecies(null)} className={`pill ${activeSpecies === null ? 'pill-active' : 'pill-idle'}`}>{t('filters.all')}</button>
                  {speciesList.map((sp) => (
                    <button key={sp} type="button" onClick={() => setActiveSpecies(sp)} className={`pill ${activeSpecies === sp ? 'pill-active' : 'pill-idle'}`}>{speciesLabel(sp, locale)}</button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('filters.status')}</p>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_FILTERS.map((sf) => (
                      <button key={sf.value} type="button" onClick={() => setStatusFilter(sf.value)} className={`pill ${statusFilter === sf.value ? 'pill-active' : 'pill-idle'}`}>{t(sf.key)}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('filters.time')}</p>
                  <div className="flex flex-wrap gap-2">
                    {TIME_FILTERS.map((tf) => (
                      <button key={tf.value} type="button" onClick={() => setTimeFilter(tf.value)} className={`pill ${timeFilter === tf.value ? 'pill-active' : 'pill-idle'}`}>{t(tf.key)}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('filters.traits')}</p>
                <div className="relative max-w-md">
                  <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" fill="currentColor"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" /></svg>
                  <input type="search" className="input pl-10" placeholder={t('filters.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="shrink-0 lg:pl-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('filters.display')}</p>
              <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
                {(['list', 'map'] as FeedMode[]).map((mode) => (
                  <button key={mode} type="button" onClick={() => setFeedMode(mode)} aria-pressed={feedMode === mode} className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all duration-300 ${feedMode === mode ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-fox-soft' : 'text-zinc-300 hover:text-white'}`}>{mode === 'list' ? t('filters.feed') : t('filters.map')}</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* РАДАР */}
        <div className="animate-fade-up mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#1C212B] p-5 sm:flex-row sm:items-center [animation-delay:80ms]">
          <div className="flex items-center gap-4">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400">
              <span className="radar-ring absolute inset-0 rounded-full border border-amber-500/50" />
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm7-5v-5a7 7 0 0 0-5.5-6.8V4a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 12v5l-2 2v1h18v-1l-2-2z" /></svg>
            </span>
            <p className="text-sm text-zinc-200">{t('radar.text')} <span className="text-zinc-400">{t('radar.hint')}</span></p>
          </div>
          <button type="button" onClick={handleRadar} disabled={radarLoading} className="btn-primary shrink-0 px-4 py-2 text-sm">{radarLoading ? t('radar.enabling') : t('radar.enable')}</button>
        </div>
        {radarMessage && <p className={`mt-2 text-xs ${radarOk ? 'text-green-400' : 'text-red-400'}`}>{radarMessage}</p>}

        {mapPickerOpen && <LocationPickerModal onConfirm={(lat, lng) => void handleLocationPicked(lat, lng)} onClose={() => setMapPickerOpen(false)} />}

        {/* ЛЕНТА */}
        <div className="animate-fade-up mt-8 [animation-delay:150ms]">
          {feedMode === 'map' ? (
            hasMapPets ? (
              <PetsMap key="home-map" pets={visiblePets} />
            ) : (
              <div className="fox-map-cursor flex min-h-[320px] items-center justify-center rounded-2xl border border-zinc-800 bg-[#1C212B] p-8 text-center">
                <div>
                  <p className="text-lg font-semibold text-zinc-200">{t('feed.mapTitle')}</p>
                  <p className="mt-1 max-w-md text-sm text-zinc-400">{t('feed.mapHint')}</p>
                </div>
              </div>
            )
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <PetCardSkeleton key={i} />)}
            </div>
          ) : error ? (
            <div className="alert-error">{error}</div>
          ) : visiblePets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-16 text-center">
              <p className="text-lg font-semibold text-zinc-300">{t('feed.emptyTitle')}</p>
              <p className="mt-1 text-sm text-zinc-500">{t('feed.emptyHint')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visiblePets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
