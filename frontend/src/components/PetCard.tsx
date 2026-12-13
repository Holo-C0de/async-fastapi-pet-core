import { useEffect, useState } from 'react';
import { useI18n } from '../lib/I18nProvider';
import { yandexMapsUrl } from '../lib/geo';
import { generatePetFlyer } from '../lib/flyer';
import { formatDateTime, speciesLabel } from '../lib/species';
import type { Pet } from '../types';
import PetDetailsModal from './PetDetailsModal';
import ReportModal from './ReportModal';
interface PetCardProps { pet: Pet; }
export default function PetCard({ pet }: PetCardProps) {
  const { t, locale } = useI18n();
  const [showContact, setShowContact] = useState(false); const [reportOpen, setReportOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false); const [copied, setCopied] = useState(false); const [flyerBusy, setFlyerBusy] = useState(false);
  const statusBadge = (status: Pet['status']) => {
    if (status === 'found') return <span className="rounded-full border border-green-500/40 bg-green-500/15 px-3 py-1 text-xs font-bold text-green-400">{t('card.found')}</span>;
    return <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">{t('card.lost')}</span>;
  };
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
    try { await navigator.clipboard.writeText(shareText()); setCopied(true); } catch { /* clipboard unavailable */ }
  }
  async function downloadFlyer() {
    setFlyerBusy(true);
    try { await generatePetFlyer(pet); } finally { setFlyerBusy(false); }
  }
  return (
    <article className="group tilt-card flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#1C212B] transition-all duration-300 hover:border-amber-500/60 hover:shadow-fox">
      <button type="button" onClick={() => setDetailsOpen(true)} className="relative aspect-video block w-full cursor-pointer overflow-hidden bg-zinc-800 text-left">
        {pet.photo_url ? <img src={pet.photo_url} alt={pet.name ?? ''} loading="lazy" className="h-full w-full object-cover transition-all duration-300 group-hover:scale-105" /> : <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C212B] to-[#12151C]"><svg viewBox="0 0 24 24" className="h-14 w-14 text-zinc-700" fill="currentColor"><path d="M12 21c-1.5 0-2.7-.9-3.4-2.1-.4.1-.9.1-1.3.1-2.2 0-4-1.6-4-3.7 0-1.1.5-2.1 1.3-2.8C4.2 11.6 4 10.8 4 10c0-2.2 1.6-4 3.9-4 .5-1.2 1.7-2 3.1-2s2.6.8 3.1 2c2.3 0 3.9 1.8 3.9 4 0 .8-.2 1.6-.6 2.5.8.7 1.3 1.7 1.3 2.8 0 2.1-1.8 3.7-4 3.7-.4 0-.9 0-1.3-.1C14.7 20.1 13.5 21 12 21z" /></svg></div>}
        <div className="absolute left-3 top-3">{statusBadge(pet.status)}</div>
      </button>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={() => setDetailsOpen(true)} className="cursor-pointer text-left text-lg font-bold text-white transition-colors duration-300 group-hover:text-amber-400">{pet.name}</button>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {pet.moderation_status === 'approved' && <span className="rounded-full border border-green-500/40 bg-green-500/15 px-2 py-0.5 text-[10px] font-semibold text-green-400">✓ {t('card.aiVerified')}</span>}
            <span className="rounded-full bg-zinc-700/40 px-3 py-1 text-xs font-semibold text-zinc-200">{speciesLabel(pet.species, locale)}{pet.breed ? ` \u00b7 ${pet.breed}` : ''}</span>
          </div>
        </div>
        <a href={yandexMapsUrl(pet.latitude, pet.longitude, pet.street)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-zinc-300 transition-colors duration-300 hover:text-amber-400"><svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-amber-500" fill="currentColor"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>{pet.street}</a>
        {pet.comment && <p className="line-clamp-2 text-sm text-zinc-300">{pet.comment}</p>}
        <p className="mt-auto pt-2 text-xs text-zinc-400">{formatDateTime(pet.created_at, locale)}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setShowContact((v) => !v)} className="btn-primary flex-1 px-3 py-2 text-sm">{showContact ? t('card.hide') : t('card.contact')}</button>
          <button type="button" onClick={openTelegram} className="btn-ghost px-3 py-2 text-sm" title={t('card.telegram')}>{t('card.telegram')}</button>
          <button type="button" onClick={() => void copyText()} className="btn-ghost px-3 py-2 text-sm" title={t('card.copied')}>{copied ? t('card.copied') : '\u29c9'}</button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void downloadFlyer()} disabled={flyerBusy} className="btn-ghost flex-1 px-3 py-2 text-sm">{flyerBusy ? '…' : t('card.flyer')}</button>
          <button type="button" onClick={() => setReportOpen(true)} className="btn-ghost px-3 py-2 text-sm" title={t('card.report')}>{t('card.report')}</button>
        </div>
        {showContact && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm"><p className="font-semibold text-amber-400">{t('card.contacts')}</p><p className="text-zinc-200">{pet.contact_phone ? `${t('card.phone')} ${pet.contact_phone}` : t('card.noPhone')}</p></div>}
      </div>
      {detailsOpen && <PetDetailsModal pet={pet} onClose={() => setDetailsOpen(false)} />}
      {reportOpen && <ReportModal petId={pet.id} petName={pet.name ?? ''} onClose={() => setReportOpen(false)} />}
    </article>
  );
}
