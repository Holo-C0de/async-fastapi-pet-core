import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import { useI18n } from '../lib/I18nProvider';
interface ReportModalProps { petId: number; petName: string; onClose: () => void; }
export default function ReportModal({ petId, petName, onClose }: ReportModalProps) {
  const { t } = useI18n();
  const [reason, setReason] = useState(''); const [error, setError] = useState<string | null>(null); const [sending, setSending] = useState(false); const [done, setDone] = useState(false);
  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); if (!reason.trim()) { setError(t('report.reasonRequired')); return; }
    setSending(true); setError(null);
    try { await api.reportPet(petId, reason.trim()); setDone(true); setTimeout(onClose, 1200); }
    catch (err) { setError(err instanceof ApiError ? err.message : t('common.error')); }
    finally { setSending(false); }
  }
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#1C212B] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold text-white">{t('report.title', { name: petName })}</h3>
        <p className="mt-1 text-sm text-zinc-400">{t('report.subtitle')}</p>
        {done ? <div className="alert-success mt-4">{t('report.success')}</div> : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && <div className="alert-error">{error}</div>}
            <textarea className="input min-h-[96px] resize-y" placeholder={t('report.placeholder')} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
            <div className="flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={onClose}>{t('report.cancel')}</button><button type="submit" className="btn-primary" disabled={sending}>{sending ? t('report.sending') : t('report.send')}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}
