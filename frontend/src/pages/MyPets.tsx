import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../lib/I18nProvider';
import { speciesLabel } from '../lib/species';
import type { Pet, PetUpdatePayload } from '../types';

interface EditPetModalProps {
  pet: Pet;
  onClose: () => void;
  onSaved: () => void;
}

function EditPetModal({ pet, onClose, onSaved }: EditPetModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState(pet.name ?? '');
  const [species, setSpecies] = useState(pet.species);
  const [breed, setBreed] = useState(pet.breed ?? '');
  const [street, setStreet] = useState(pet.street);
  const [comment, setComment] = useState(pet.comment);
  const [latitude, setLatitude] = useState(pet.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(pet.longitude?.toString() ?? '');
  const [contactEmail, setContactEmail] = useState(pet.contact_email ?? '');
  const [contactPhone, setContactPhone] = useState(pet.contact_phone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!species.trim()) {
      setError(t('create.speciesRequired'));
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {
      setError(t('create.contactRequired'));
      return;
    }

    const lat = latitude.trim() ? Number(latitude) : null;
    const lng = longitude.trim() ? Number(longitude) : null;
    const hadCoordinates = pet.latitude !== null && pet.longitude !== null;
    if ((lat === null) !== (lng === null) || (hadCoordinates && (lat === null || lng === null))) {
      setError(t('create.mapRequired'));
      return;
    }
    if (lat !== null && lng !== null && (!Number.isFinite(lat) || !Number.isFinite(lng))) {
      setError(t('create.mapRequired'));
      return;
    }

    const payload: PetUpdatePayload = {
      name: name.trim(),
      species: species.trim(),
      breed: breed.trim(),
      street: street.trim(),
      comment: comment.trim(),
      contact_email: contactEmail.trim(),
      contact_phone: contactPhone.trim(),
    };
    if (lat !== null && lng !== null) {
      payload.latitude = lat;
      payload.longitude = lng;
    }

    setSaving(true);
    try {
      await api.updatePet(pet.id, payload);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/70 p-4" onClick={onClose}>
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-zinc-800 bg-[#1C212B] p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="text-2xl font-bold text-white">{t('myPets.edit')}</h2>
        {error && <div className="alert-error mt-4">{error}</div>}
        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <div>
            <label className="label" htmlFor="edit-name">{t('create.nameLabel')}</label>
            <input id="edit-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="edit-species">{t('create.speciesLabel')}</label>
              <input id="edit-species" className="input" value={species} onChange={(e) => setSpecies(e.target.value)} maxLength={50} required />
            </div>
            <div>
              <label className="label" htmlFor="edit-breed">{t('create.breedLabel')}</label>
              <input id="edit-breed" className="input" value={breed} onChange={(e) => setBreed(e.target.value)} maxLength={100} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="edit-street">{t('create.streetLabel')}</label>
            <input id="edit-street" className="input" value={street} onChange={(e) => setStreet(e.target.value)} maxLength={100} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="edit-latitude">{t('create.latitude')}</label>
              <input id="edit-latitude" className="input" type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="edit-longitude">{t('create.longitude')}</label>
              <input id="edit-longitude" className="input" type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="edit-comment">{t('create.traitsLabel')}</label>
            <textarea id="edit-comment" className="input min-h-[80px] resize-y" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="edit-phone">{t('create.phone')}</label>
              <input id="edit-phone" className="input" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} maxLength={100} />
            </div>
            <div>
              <label className="label" htmlFor="edit-email">Email</label>
              <input id="edit-email" className="input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} maxLength={100} />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn-ghost px-4 py-2" onClick={onClose} disabled={saving}>{t('report.cancel')}</button>
            <button type="submit" className="btn-primary px-4 py-2" disabled={saving}>{saving ? t('auth.waiting') : t('settings.save')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MyPets() {
  const { token } = useAuth();
  const { t, locale } = useI18n();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Pet | null>(null);
  const [closingId, setClosingId] = useState<number | null>(null);

  const loadPets = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setPets(await api.getMyPets());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('feed.loadError'));
    } finally {
      setLoading(false);
    }
  }, [token, t]);

  useEffect(() => { void loadPets(); }, [loadPets]);

  async function closePet(pet: Pet) {
    if (!window.confirm(t('myPets.closeConfirm', { name: pet.name ?? `#${pet.id}` }))) return;
    setClosingId(pet.id);
    setError(null);
    try {
      await api.markPetFound(pet.id);
      await loadPets();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setClosingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white">{t('myPets.title')}</h1>
      {error && <div className="alert-error mt-6">{error}</div>}
      {loading ? (
        <p className="mt-8 text-zinc-400">{t('auth.waiting')}</p>
      ) : pets.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
          <p className="text-lg font-semibold text-zinc-300">{t('myPets.empty')}</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {pets.map((pet) => (
            <article key={pet.id} className="rounded-2xl border border-zinc-800 bg-[#1C212B] p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                {pet.photo_url ? (
                  <img src={pet.photo_url} alt={pet.name ?? `#${pet.id}`} loading="lazy" className="h-48 w-full rounded-xl border border-zinc-800 object-cover sm:h-40 sm:w-40" />
                ) : (
                  <div className="flex h-48 w-full items-center justify-center rounded-xl border border-zinc-800 bg-[#161A23] text-5xl text-zinc-700 sm:h-40 sm:w-40">🐾</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-white">{pet.name || `#${pet.id}`}</h2>
                      <p className="mt-1 text-sm text-zinc-400">{speciesLabel(pet.species, locale)}{pet.breed ? ` · ${pet.breed}` : ''}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pet.status === 'found' ? 'border border-green-500/40 bg-green-500/15 text-green-300' : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'}`}>
                      {pet.status === 'found' ? t('card.found') : t('card.lost')}
                    </span>
                  </div>
                  {pet.comment && <p className="mt-3 text-sm text-zinc-300">{pet.comment}</p>}
                  <p className="mt-2 text-xs text-zinc-500">ID: {pet.id}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" className="btn-ghost px-4 py-2" onClick={() => setEditing(pet)} disabled={closingId === pet.id}>{t('myPets.edit')}</button>
                    {pet.status === 'active' && (
                      <button type="button" className="btn-primary px-4 py-2" onClick={() => void closePet(pet)} disabled={closingId === pet.id}>
                        {closingId === pet.id ? t('auth.waiting') : t('myPets.close')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && <EditPetModal key={editing.id} pet={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void loadPets(); }} />}
    </main>
  );
}
