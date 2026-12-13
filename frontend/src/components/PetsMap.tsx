import { useEffect, useRef } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useI18n } from '../lib/I18nProvider';
import { yandexMapsUrl } from '../lib/geo';
import { formatDateTime, speciesLabel } from '../lib/species';
import type { Pet } from '../types';

const DEFAULT_CENTER: [number, number] = [55.751244, 37.618423];

const pinIcon = L.divIcon({
  className: 'fox-marker',
  html: `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 39 C7 31 2 22 2 14 C2 6.8 7.8 1 15 1 C22.2 1 28 6.8 28 14 C28 22 23 31 15 39 Z" fill="#f97316" stroke="#18181b" stroke-width="1.5"/><circle cx="15" cy="14" r="5" fill="#fafafa"/></svg>`,
  iconSize: [30, 40],
  iconAnchor: [15, 38],
  popupAnchor: [0, -38],
});

function MapSetup({ pets }: { pets: Pet[] }) {
  const map = useMap();
  const mapRef = useRef<L.Map | null>(null);
  useEffect(() => {
    mapRef.current = map;
    map.attributionControl.setPrefix(false);
    return () => {
      try {
        mapRef.current?.remove();
      } catch {
        /* instance already destroyed */
      }
      const container = map.getContainer() as (HTMLElement & { _leaflet_id?: number }) | null;
      if (container) {
        delete container._leaflet_id;
      }
      mapRef.current = null;
    };
  }, [map]);
  useEffect(() => {
    const points = pets
      .filter((p) => p.latitude !== null && p.longitude !== null)
      .map((p) => [p.latitude as number, p.longitude as number] as [number, number]);
    if (points.length === 1) {
      map.setView(points[0], 15);
    } else if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points).pad(0.25), { maxZoom: 15 });
    } else {
      map.setView(DEFAULT_CENTER, 10);
    }
  }, [map, pets]);
  return null;
}

interface PetsMapProps {
  pets: Pet[];
}

export default function PetsMap({ pets }: PetsMapProps) {
  const { t, locale } = useI18n();
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800">
      <MapContainer center={DEFAULT_CENTER} zoom={10} className="h-[480px] w-full" scrollWheelZoom>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapSetup pets={pets} />
        {pets.map((pet) =>
          pet.latitude !== null && pet.longitude !== null ? (
            <Marker key={pet.id} position={[pet.latitude, pet.longitude]} icon={pinIcon}>
              <Popup>
                <div className="max-w-[220px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-zinc-900">{pet.name ?? ''}</p>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pet.status === 'found' ? 'border-green-600/40 bg-green-500/15 text-green-700' : 'border-amber-600/40 bg-amber-500/15 text-amber-700'}`}>
                      {pet.status === 'found' ? t('card.found') : t('card.lost')}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600">
                    {speciesLabel(pet.species, locale)}{pet.breed ? ` · ${pet.breed}` : ''}
                  </p>
                  {pet.street && <a href={yandexMapsUrl(pet.latitude, pet.longitude, pet.street)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-orange-600 underline">{pet.street}</a>}
                  {pet.comment && <p className="text-xs text-zinc-700">{pet.comment}</p>}
                  <p className="text-[11px] text-zinc-500">{formatDateTime(pet.created_at, locale)}</p>
                  <p className="text-xs font-semibold text-zinc-800">
                    {pet.contact_phone ? `${t('card.phone')} ${pet.contact_phone}` : t('card.noPhone')}
                  </p>
                </div>
              </Popup>
            </Marker>
          ) : null,
        )}
      </MapContainer>
    </div>
  );
}
