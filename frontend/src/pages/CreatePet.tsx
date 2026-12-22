import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api';
import Spinner from '../components/Spinner';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../lib/I18nProvider';
import { reverseGeocodeStreet } from '../lib/geo';
import { speciesLabel } from '../lib/species';

const DEFAULT_CENTER: [number, number] = [55.751244, 37.618423];

const foxTailIcon = L.divIcon({
  className: 'fox-marker',
  html: `<svg width="44" height="56" viewBox="0 0 44 56" xmlns="http://www.w3.org/2000/svg"><path d="M22 54 C10 47 7 34 11 22 C13 15 19 9 27 7 C33 5 38 8 38 14 C38 26 34 40 26 51 Z" fill="#f97316" stroke="#18181b" stroke-width="1.5"/><path d="M22 54 C19 51 17 47 16 43 L23 49 Z" fill="#fafafa"/><circle cx="22" cy="53" r="2.5" fill="#fafafa"/></svg>`,
  iconSize: [44, 56],
  iconAnchor: [22, 54],
});

function MapClickCatcher({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat, e.latlng.lng),
  });
  return null;
}

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 14, { duration: 1.5 });
  }, [center, map]);
  useEffect(() => {
    map.attributionControl.setPrefix(false);
  }, [map]);
  return null;
}

export default function CreatePet() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, locale } = useI18n();

  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost';

  const [reportType, setReportType] = useState<'lost' | 'found'>(initialType);
  const [name, setName] = useState('');
  const [speciesList, setSpeciesList] = useState<string[]>([]);
  const [species, setSpecies] = useState('');
  const [breed, setBreed] = useState('');
  const [street, setStreet] = useState('');
  const [comment, setComment] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [contactPhone, setContactPhone] = useState('');

  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);

  const [sending, setSending] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [streetLoading, setStreetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const autoStreetRef = useRef<string | null>(null);
  const geocodeSeqRef = useRef(0);
  const aiSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    api.getSpecies().then((list) => {
      if (!cancelled) setSpeciesList(list);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  function handlePick(lat: number, lng: number) {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
    if (street.trim() && street.trim() !== autoStreetRef.current) {
      return;
    }
    setStreetLoading(true);
    const seq = ++geocodeSeqRef.current;
    reverseGeocodeStreet(lat, lng)
      .then((value) => {
        if (value && seq === geocodeSeqRef.current) {
          autoStreetRef.current = value;
          setStreet(value);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (seq === geocodeSeqRef.current) setStreetLoading(false);
      });
  }

  function handleGetLocation() {
    if (!navigator.geolocation) {
      alert(t('create.geoUnsupported'));
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setMapCenter([lat, lng]);
        handlePick(lat, lng);
        setGeoLoading(false);
      },
      () => {
        alert(t('create.geoError'));
        setGeoLoading(false);
      },
      { timeout: 10000 }
    );
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setPhoto(file);
    setAiHint(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    if (!file) return;

    // AI-проверка фото: не животное -> отклоняем, иначе автозаполнение вида/породы.
    const seq = ++aiSeqRef.current;
    setAiChecking(true);
    try {
      const analysis = await api.analyzePhoto(file);
      if (seq !== aiSeqRef.current) return;
      if (!analysis.animal) {
        setPhoto(null);
        if (photoPreview) URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
        e.target.value = '';
        setError(t('create.aiReject'));
        return;
      }
      if (analysis.species && !species.trim()) setSpecies(analysis.species);
      if (analysis.breed && !breed.trim()) setBreed(analysis.breed);
      const kind = speciesLabel(analysis.species ?? '', locale);
      setAiHint(t('create.aiSuggestion', { kind }));
    } catch {
      // AI недоступен (503 / сеть) — принимаем фото без проверки.
    } finally {
      if (seq === aiSeqRef.current) setAiChecking(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const lat = Number.parseFloat(latitude);
    const lng = Number.parseFloat(longitude);

    if (!species.trim()) {
      setError(t('create.speciesRequired'));
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {
      setError(t('create.contactRequired'));
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError(t('create.mapRequired'));
      return;
    }

    setSending(true);
    try {
      await api.createPet({
        name: name.trim() || undefined,
        species: species.trim(),
        breed: breed.trim() || undefined,
        street: street.trim(),
        comment: comment.trim(),
        latitude: lat,
        longitude: lng,
        contact_email: contactEmail.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        photo,
        report_type: reportType,
      });
      navigate('/', { state: { created: true } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('create.createError'));
      setSending(false);
    }
  }

  if (sending) return <Spinner label={t('create.sending')} />;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white">{t('create.title')} <span className="text-amber-500">{t('create.titleAccent')}</span></h1>
      <p className="mt-2 text-zinc-400">{t('create.subtitle')}</p>
      {error && <div className="alert-error mt-6">{error}</div>}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-[#1C212B]/80 p-6">

          <div className="mb-2 flex rounded-xl border border-zinc-700 bg-[#161A23] p-1">
            <button
              type="button"
              onClick={() => setReportType('lost')}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all duration-300 ${
                reportType === 'lost'
                  ? 'bg-rose-500/20 text-rose-300 shadow-sm border border-rose-500/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('create.lostBtn')}
            </button>
            <button
              type="button"
              onClick={() => setReportType('found')}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all duration-300 ${
                reportType === 'found'
                  ? 'bg-emerald-500/20 text-emerald-300 shadow-sm border border-emerald-500/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('create.foundBtn')}
            </button>
          </div>

          <div>
            <label className="label" htmlFor="pet-name">{t('create.nameLabel')}</label>
            <input id="pet-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('create.namePlaceholder')} />
          </div>

          <div>
            <label className="label" htmlFor="pet-species">{t('create.speciesLabel')}</label>
            <input
              id="pet-species"
              className="input"
              list="species-suggestions"
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              placeholder={t('create.speciesPlaceholder')}
              maxLength={50}
            />
            <datalist id="species-suggestions">
              {speciesList.map((sp) => <option key={sp} value={sp} />)}
            </datalist>
          </div>

          <div>
            <label className="label" htmlFor="pet-breed">{t('create.breedLabel')}</label>
            <input
              id="pet-breed"
              className="input"
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              placeholder={t('create.breedPlaceholder')}
              maxLength={100}
            />
          </div>

          <div>
            <label className="label" htmlFor="pet-street">{t('create.streetLabel')}</label>
            <input id="pet-street" className="input" value={street} onChange={(e) => setStreet(e.target.value)} placeholder={t('create.streetPlaceholder')} />
            {streetLoading && <p className="mt-1 text-xs text-zinc-400">{t('create.streetDetecting')}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="pet-lat">{t('create.latitude')}</label>
              <input id="pet-lat" className="input" type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="55.751244" />
            </div>
            <div>
              <label className="label" htmlFor="pet-lng">{t('create.longitude')}</label>
              <input id="pet-lng" className="input" type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="37.618423" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="pet-comment">{t('create.traitsLabel')}</label>
            <textarea id="pet-comment" className="input min-h-[80px] resize-y" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('create.traitsPlaceholder')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="pet-phone">{t('create.phone')}</label>
              <input id="pet-phone" className="input" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+7 900 000-00-00" />
            </div>
            <div>
              <label className="label" htmlFor="pet-email">Email</label>
              <input id="pet-email" className="input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="you@mail.com" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="pet-photo">{t('create.photo')}</label>
            <input id="pet-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="block w-full cursor-pointer rounded-xl border border-dashed border-zinc-700 bg-[#161A23] px-4 py-3 text-sm text-zinc-400 transition-all duration-300 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-amber-500 file:hover:bg-amber-500" />
            {aiChecking && <p className="mt-2 text-xs text-zinc-400">🦊 {t('create.aiChecking')}</p>}
            {!aiChecking && aiHint && <p className="mt-2 text-xs text-amber-400">{aiHint}</p>}
            {photoPreview && <img src={photoPreview} alt={t('create.previewAlt')} className="mt-3 h-40 w-full rounded-xl border border-zinc-800 object-cover" />}
          </div>

          <button type="submit" className="btn-primary w-full">{t('create.publish')}</button>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleGetLocation}
            disabled={geoLoading}
            className="btn-ghost flex items-center justify-center gap-2 self-end px-4 py-2 text-sm"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="3" />
              <line x1="12" y1="2" x2="12" y2="6" />
              <line x1="12" y1="18" x2="12" y2="22" />
              <line x1="2" y1="12" x2="6" y2="12" />
              <line x1="18" y1="12" x2="22" y2="12" />
            </svg>
            {geoLoading ? t('create.locating') : t('create.myLocation')}
          </button>

          <div className="fox-map-cursor overflow-hidden rounded-2xl border border-zinc-800 flex-1">
            <MapContainer center={mapCenter} zoom={10} className="h-full min-h-[480px] w-full" scrollWheelZoom>
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapClickCatcher onPick={handlePick} />
              <MapController center={mapCenter} />
              {latitude && longitude && (
                <Marker position={[Number.parseFloat(latitude), Number.parseFloat(longitude)]} icon={foxTailIcon} />
              )}
            </MapContainer>
          </div>
        </div>
      </form>
    </main>
  );
}
