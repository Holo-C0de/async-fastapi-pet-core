import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, api } from '../api';
import PetDetailsModal from '../components/PetDetailsModal';
import { useI18n } from '../lib/I18nProvider';
import type { Pet } from '../types';

export default function PetDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [pet, setPet] = useState<Pet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const petId = Number(id);
    if (!Number.isInteger(petId) || petId <= 0) {
      setError(t('feed.emptyTitle'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    api.getPet(petId)
      .then((data) => { if (!cancelled) setPet(data); })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('feed.loadError'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, t]);

  if (loading) {
    return <main className="mx-auto max-w-2xl px-4 py-10"><p className="text-zinc-400">{t('auth.waiting')}</p></main>;
  }

  if (!pet) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-2xl font-bold text-white">{t('feed.emptyTitle')}</h1>
        {error && <p className="mt-3 text-sm text-zinc-400">{error}</p>}
        <button type="button" className="btn-ghost mt-6 px-4 py-2" onClick={() => navigate('/')}>{t('nav.ads')}</button>
      </main>
    );
  }

  return <PetDetailsModal pet={pet} page onClose={() => navigate('/')} />;
}
