import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api } from '../api';
import HeroFox from '../components/HeroFox';
import PetCard from '../components/PetCard';
import { enablePushNotifications } from '../push';
import { speciesLabel, TIME_FILTERS } from '../lib/species';
import type { Pet } from '../types';

type TimeFilterValue = (typeof TIME_FILTERS)[number]['value'];
type StatusFilter = 'all' | 'lost' | 'found';
type FeedMode = 'list' | 'map';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'lost', label: 'Пропал' },
  { value: 'found', label: 'Найден' },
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
        status: statusFilter === 'all' ? undefined : statusFilter,
      });
      setPets(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось загрузить объявления');
    } finally {
      setLoading(false);
    }
  }, [activeSpecies, timeFilter, statusFilter]);

  useEffect(() => { void loadPets(); }, [loadPets]);

  const visiblePets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter((p) =>
      [p.name, p.street, p.comment ?? ''].some((field) =>
        field.toLowerCase().includes(q)
      )
    );
  }, [pets, search]);

  async function handleRadar() {
    setRadarLoading(true);
    setRadarMessage(null);
    try {
      setRadarMessage(await enablePushNotifications());
      setRadarOk(true);
    } catch (err) {
      setRadarMessage(err instanceof Error ? err.message : 'Ошибка при подключении');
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
              Быстрый поиск и спасение питомцев
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Потерялся питомец? <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-amber-400 to-orange-600 bg-clip-text text-transparent">
                Мы поможем найти.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-zinc-300 sm:text-lg">
              Народные объявления и гео-оповещения для поиска любых животных — от кошек и собак до экзотических лис. Экспертные инструкции по безопасной поимке и первой помощи.
            </p>

            {/* ОБНОВЛЕННЫЕ КНОПКИ */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/create?type=lost" className="btn-primary">
                Пропал питомец
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-first-aid', { detail: { mode: 'stray' } }))}
                className="btn-ghost"
              >
                Я нашёл питомца
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-first-aid', { detail: { mode: 'emergency' } }))}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-2.5 font-semibold text-rose-300 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-500/20 active:translate-y-0 active:scale-95"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 3h4V5h-4v1zm1 5v2H9v2h2v2h2v-2h2v-2h-2v-2h-2z" /></svg>
                Первая помощь животному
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
                Карта ветклиник
              </a>
            </div>
          </div>

          <div className="relative hidden shrink-0 self-center md:block">
            <div className="absolute inset-0 scale-125 rounded-full bg-amber-500/15 blur-3xl" />
            <HeroFox className="relative w-56 animate-float-3d lg:w-72" />
          </div>
        </div>
      </section>

      {/* ФИЛЬТРЫ */}
      <section id="pets" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="glass animate-fade-up mt-6 rounded-2xl p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Вид животного</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setActiveSpecies(null)} className={`pill ${activeSpecies === null ? 'pill-active' : 'pill-idle'}`}>Все</button>
                  {speciesList.map((sp) => (
                    <button key={sp} type="button" onClick={() => setActiveSpecies(sp)} className={`pill ${activeSpecies === sp ? 'pill-active' : 'pill-idle'}`}>{speciesLabel(sp)}</button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Статус</p>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_FILTERS.map((sf) => (
                      <button key={sf.value} type="button" onClick={() => setStatusFilter(sf.value)} className={`pill ${statusFilter === sf.value ? 'pill-active' : 'pill-idle'}`}>{sf.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Время публикации</p>
                  <div className="flex flex-wrap gap-2">
                    {TIME_FILTERS.map((tf) => (
                      <button key={tf.value} type="button" onClick={() => setTimeFilter(tf.value)} className={`pill ${timeFilter === tf.value ? 'pill-active' : 'pill-idle'}`}>{tf.label}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Специальные приметы</p>
                <div className="relative max-w-md">
                  <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" fill="currentColor"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" /></svg>
                  <input type="search" className="input pl-10" placeholder="рыжий, ошейник..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="shrink-0 lg:pl-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Отображение</p>
              <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
                {(['list', 'map'] as FeedMode[]).map((mode) => (
                  <button key={mode} type="button" onClick={() => setFeedMode(mode)} aria-pressed={feedMode === mode} className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all duration-300 ${feedMode === mode ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-fox-soft' : 'text-zinc-300 hover:text-white'}`}>{mode === 'list' ? 'Лента' : 'На карте'}</button>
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
            <p className="text-sm text-zinc-200">Гуляете с собакой в этом районе? <span className="text-zinc-400">Подключите уведомления.</span></p>
          </div>
          <button type="button" onClick={handleRadar} disabled={radarLoading} className="btn-primary shrink-0 px-4 py-2 text-sm">{radarLoading ? 'Подключаем...' : 'Включить радар'}</button>
        </div>
        {radarMessage && <p className={`mt-2 text-xs ${radarOk ? 'text-green-400' : 'text-red-400'}`}>{radarMessage}</p>}

        {/* ЛЕНТА */}
        <div className="animate-fade-up mt-8 [animation-delay:150ms]">
          {feedMode === 'map' ? (
            <div className="fox-map-cursor flex min-h-[320px] items-center justify-center rounded-2xl border border-zinc-800 bg-[#1C212B] p-8 text-center">
              <div>
                <p className="text-lg font-semibold text-zinc-200">Карта района</p>
                <p className="mt-1 max-w-md text-sm text-zinc-400">Здесь объявления лягут на карту. Пока переключитесь обратно на «Ленту».</p>
              </div>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <PetCardSkeleton key={i} />)}
            </div>
          ) : error ? (
            <div className="alert-error">{error}</div>
          ) : visiblePets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-16 text-center">
              <p className="text-lg font-semibold text-zinc-300">Объявлений не нашлось</p>
              <p className="mt-1 text-sm text-zinc-500">Попробуйте изменить фильтры.</p>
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