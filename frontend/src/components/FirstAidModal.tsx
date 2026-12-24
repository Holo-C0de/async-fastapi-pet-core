import { type ReactNode, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/I18nProvider';
import { speciesLabel } from '../lib/i18n';
import { ALL_GUIDES, GUIDES_BY_GROUP, GROUP_ORDER } from '../lib/firstAid';
import type { ScenarioKind } from '../lib/firstAid';

interface FirstAidModalProps {
  onClose: () => void;
  initialMode?: 'emergency' | 'stray';
}

const SCENARIO_ICONS: Record<ScenarioKind, ReactNode> = {
  catch: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.2-2.6 5.6-.9.9-1.4 1.9-1.4 3.1V19a3 3 0 0 1-6 0v-1.3c0-1.2-.5-2.2-1.4-3.1C6.2 13.2 5 11.4 5 9a7 7 0 0 1 7-7zm-2 8.5A1.5 1.5 0 1 0 8.5 9 1.5 1.5 0 0 0 10 10.5zm5.5 0A1.5 1.5 0 1 0 14 9a1.5 1.5 0 0 0 1.5 1.5z" /></svg>,
  trauma: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2 4 6v6c0 5 3.4 9.4 8 10 4.6-.6 8-5 8-10V6l-8-4zm-1 7h2v3h3v2h-3v3h-2v-3H8v-2h3V9z" /></svg>,
  poison: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-3 7a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 9 9zm6 0a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 15 9zm-5.3 8.5L8.5 15.8A5.5 5.5 0 0 1 12 14.5a5.5 5.5 0 0 1 3.5 1.3l-1.2 1.7A3.5 3.5 0 0 0 12 16.5a3.5 3.5 0 0 0-2.3 1z" /></svg>,
  heat: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm-1-5h2v2h-2zm0-8h2v6h-2z" /></svg>,
  cold: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M22 11h-4.2l3-3-1.4-1.4-4.4 4.4h-2.6V8.4l4.4-4.4L15.4 2.6l-3 3V1h-2v4.6l-3-3L6 4l4.4 4.4v2.6H7.8L3.4 6.6 2 8l3 3H1v2h4l-3 3 1.4 1.4 4.4-4.4h2.6v2.6L8 20l1.4 1.4 3-3V23h2v-4.6l3 3L18.6 20l-4.4-4.4v-2.6h2.6l4.4 4.4L22.6 16l-3-3H22v-2z" /></svg>,
  food: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-2h2zm0-4h-2V7h2z" /></svg>,
};

const VET_EXOTIC_URL = 'https://yandex.ru/maps/?text=' + encodeURIComponent('ветклиника экзотолог 24 часа');
const VET_URL = 'https://yandex.ru/maps/?text=' + encodeURIComponent('ветклиника 24 часа');

function renderLinks(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g);
  if (parts.length === 1) return [text];
  const nodes: ReactNode[] = [];
  parts.forEach((part, i) => {
    const mod = i % 3;
    if (mod === 0) {
      if (part) nodes.push(part);
    } else if (mod === 1) {
      const label = part;
      const url = parts[i + 1];
      nodes.push(
        <a key={`${keyPrefix}-l${i}`} href={url} target="_blank" rel="noreferrer" className="text-emerald-700 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-600">
          {label}
        </a>,
      );
    }
  });
  return nodes;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const boldParts = text.split(/\*\*(.+?)\*\*/g);
  boldParts.forEach((part, i) => {
    if (!part) return;
    const key = `${keyPrefix}-${i}`;
    if (i % 2 === 1) {
      nodes.push(<strong key={key}>{renderLinks(part, key)}</strong>);
    } else {
      nodes.push(...renderLinks(part, key));
    }
  });
  return nodes;
}

const GROUP_LABEL_KEYS = {
  pets: 'aid.groupPets',
  farm: 'aid.groupFarm',
  wild: 'aid.groupWild',
} as const;

export default function FirstAidModal({ onClose, initialMode = 'emergency' }: FirstAidModalProps) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(initialMode === 'stray' ? 'cat' : 'dog');

  const guide = useMemo(() => ALL_GUIDES.find((g) => g.id === selectedId) ?? ALL_GUIDES[0], [selectedId]);
  const vetUrl = guide.exotics ? VET_EXOTIC_URL : VET_URL;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('aid.title')}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{t('aid.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/80 p-2 text-slate-500 transition hover:bg-white hover:text-slate-800"
            aria-label={t('aid.close')}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <label className="block text-sm font-semibold text-slate-700" htmlFor="aid-animal-select">
            {t('aid.chooseAnimal')}
          </label>
          <select
            id="aid-animal-select"
            value={guide.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            {GROUP_ORDER.map((group) => (
              <optgroup key={group} label={t(GROUP_LABEL_KEYS[group])}>
                {GUIDES_BY_GROUP[group].map((g) => (
                  <option key={g.id} value={g.id}>
                    {speciesLabel(g.id, locale)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-900">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 fill-amber-500"><path d="M12 2 1 21h22L12 2zm1 15h-2v-2h2v2zm0-4h-2V8h2v5z" /></svg>
            <span>{t('aid.safetyWarning')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">{t('aid.recognitionNote')}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {renderInline(t('aid.recognitionSources'), 'recognition-sources')}
          </p>

          <div className="mt-4 space-y-4">
            {guide.scenarios.map((scenario, sIdx) => (
              <section key={`${guide.id}-${scenario.kind}-${sIdx}`} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                    {SCENARIO_ICONS[scenario.kind]}
                  </span>
                  <h3 className="text-[15px] font-bold text-slate-900">{scenario.title}</h3>
                </div>

                <div className="space-y-3 px-4 py-3.5">
                  {scenario.recognize && scenario.recognize.length > 0 && (
                    <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                      <h4 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-sky-800">
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-sky-600"><path d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" /></svg>
                        {t('aid.recognize')}
                      </h4>
                      <ul className="mt-1.5 space-y-1.5">
                        {scenario.recognize.map((item, i) => (
                          <li key={`recognize-${sIdx}-${i}`} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-700">
                            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                            <span>{renderInline(item, `recognize-${sIdx}-${i}`)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h4 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-emerald-700">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-emerald-600"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" /></svg>
                      {t('aid.do')}
                    </h4>
                    <ul className="mt-1.5 space-y-1.5">
                      {scenario.dos.map((item, i) => (
                        <li key={`do-${i}`} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-700">
                          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{renderInline(item, `do-${sIdx}-${i}`)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-rose-700">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-rose-600"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z" /></svg>
                      {t('aid.dont')}
                    </h4>
                    <ul className="mt-1.5 space-y-1.5">
                      {scenario.donts.map((item, i) => (
                        <li key={`dont-${i}`} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-700">
                          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                          <span>{renderInline(item, `dont-${sIdx}-${i}`)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>

        <footer className="space-y-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <a
              href={vetUrl}
              target="_blank"
              rel="noreferrer"
              className="flex-1 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              {guide.exotics ? t('aid.findVet') : t('aid.findVetGeneric')}
            </a>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/create?type=found');
              }}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
            >
              {t('aid.createAd')}
            </button>
          </div>
          <a
            href="/animal-control"
            target="_blank"
            rel="noreferrer"
            className="text-center text-sm font-semibold text-emerald-700 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-600"
          >
            {t('animalControl.title')}
          </a>
          <p className="text-center text-xs font-semibold text-rose-700">{t('aid.emergency')}</p>
          <p className="text-center text-[11.5px] leading-snug text-slate-400">{t('aid.sources')}</p>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
