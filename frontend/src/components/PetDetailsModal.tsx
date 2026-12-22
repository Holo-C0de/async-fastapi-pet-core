import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '../api';
import { useI18n } from '../lib/I18nProvider';
import { yandexMapsUrl } from '../lib/geo';
import { generatePetFlyer } from '../lib/flyer';
import { formatDateTime, speciesLabel } from '../lib/species';
import type { Pet, PetMatch } from '../types';
import ReportModal from './ReportModal';

interface PetDetailsModalProps {
  pet: Pet;
  onClose: () => void;
}

export default function PetDetailsModal({ pet: initialPet, onClose }: PetDetailsModalProps) {
  const { t, locale } = useI18n();
  const [pet, setPet] = useState<Pet>(initialPet);
  const [matches, setMatches] = useState<PetMatch[]>([]);
  const [copied, setCopied] = useState(false);
  const [flyerBusy, setFlyerBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setPet(initialPet);
  }, [initialPet]);

  const loadMatches = useCallback(async (petId: number) => {
    try {
      setMatches(await api.getPetMatches(petId));
    } catch {
      setMatches([]);
    }
  }, []);

  useEffect(() => {
    void loadMatches(pet.id);
  }, [pet.id, loadMatches]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const shareText = () => {
    const kind = pet.report_type === 'found' ? '🏠 Найден питомец!' : '🆘 Пропал питомец!';
    return `${kind} ${pet.species}${pet.breed ? ` (${pet.breed})` : ''}. Район: ${pet.street ?? 'не указан'}.${pet.comment ? ` Приметы: ${pet.comment}` : ''}`;
  };

  function openTelegram() {
    const url = `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(shareText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(shareText());
      setCopied(true);
    } catch {
      /* буфер обмена недоступен */
    }
  }

  async function downloadFlyer() {
    setFlyerBusy(true);
    try {
      await generatePetFlyer(pet);
    } finally {
      setFlyerBusy(false);
    }
  }

  async function openMatch(match: PetMatch) {
    try {
      const full = await api.getPet(match.id);
      setPet(full);
    } catch (err) {
      if (!(err instanceof ApiError)) setMatches([]);
    }
  }

  const statusBadge = pet.status === 'found'
    ? <span className="rounded-full border border-green-500/40 bg-green-500/15 px-3 py-1 text-xs font-bold text-green-400">{t('card.found')}</span>
    : <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">{t('card.lost')}</span>;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/70 p-4" onClick={onClose}>
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-zinc-800 bg-[#1C212B] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-zinc-800">
          {pet.photo_url
            ? <img src={pet.photo_url} alt={pet.name ?? ''} className="h-full w-full object-cover" />
            : <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C212B] to-[#12151C]"><span className="text-5xl opacity-40">🐾</span></div>}
          <div className="absolute left-3 top-3">{statusBadge}</div>
          <button type="button" onClick={onClose} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#12151C]/80 text-zinc-300 transition-colors hover:text-white" aria-label="✕">✕</button>
        </div>

        <div className="flex flex-col gap-3 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-bold text-white">{pet.name}</h3>
            <span className="rounded-full bg-zinc-700/40 px-3 py-1 text-xs font-semibold text-zinc-200">{speciesLabel(pet.species, locale)}{pet.breed ? ` · ${pet.breed}` : ''}</span>
          </div>

          <a href={yandexMapsUrl(pet.latitude, pet.longitude, pet.street)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-zinc-300 transition-colors hover:text-amber-400">📍 {pet.street}</a>
          {pet.comment && <p className="text-sm text-zinc-300">{pet.comment}</p>}
          <p className="text-xs text-zinc-400">{formatDateTime(pet.created_at, locale)}</p>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <p className="font-semibold text-amber-400">{t('card.contacts')}</p>
            <p className="text-zinc-200">{pet.contact_phone ? `${t('card.phone')} ${pet.contact_phone}` : t('card.noPhone')}</p>
            {pet.contact_email && <p className="text-zinc-200">{pet.contact_email}</p>}
          </div>

          {matches.length > 0 && (
            <div className="rounded-xl border border-zinc-800 bg-[#12151C] p-4">
              <p className="text-sm font-bold text-white">{t('matches.title')}</p>
              <p className="text-xs text-zinc-400">{t('matches.subtitle')}</p>
              <div className="mt-3 space-y-2">
                {matches.map((match) => (
                  <div key={match.id} className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-[#1C212B] p-2">
                    {match.photo_url
                      ? <img src={match.photo_url} alt={match.name ?? ''} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                      : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-xl opacity-50">🐾</div>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{match.name ?? '—'} <span className="text-xs font-normal text-zinc-400">{speciesLabel(match.species, locale)}{match.breed ? ` · ${match.breed}` : ''}</span></p>
                      <p className="truncate text-xs text-zinc-400">
                        {typeof match.similarity === 'number'
                          ? `${t('matches.similarity', { percent: String(Math.round(match.similarity * 100)) })}`
                          : t('matches.kmAway', { km: String(match.distance_km ?? 0) })}
                      </p>
                    </div>
                    <button type="button" onClick={() => void openMatch(match)} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">{t('matches.open')}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" onClick={() => void downloadFlyer()} disabled={flyerBusy} className="btn-ghost flex-1 px-3 py-2 text-sm">{flyerBusy ? '…' : t('card.flyer')}</button>
            <button type="button" onClick={openTelegram} className="btn-ghost px-3 py-2 text-sm">{t('card.telegram')}</button>
            <button type="button" onClick={() => void copyText()} className="btn-ghost px-3 py-2 text-sm" title={t('card.copied')}>{copied ? t('card.copied') : '⧉'}</button>
            <button type="button" onClick={() => setReportOpen(true)} className="btn-ghost px-3 py-2 text-sm">{t('card.report')}</button>
          </div>
          {pet.moderation_status === 'approved' && <p className="text-[10px] font-semibold text-green-400">✓ {t('card.aiVerified')}</p>}
        </div>
      </div>

      {reportOpen && <ReportModal petId={pet.id} petName={pet.name ?? ''} onClose={() => setReportOpen(false)} />}
    </div>
  );
}
