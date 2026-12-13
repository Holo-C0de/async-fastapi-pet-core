import { useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useI18n } from '../lib/I18nProvider';

const DEFAULT_CENTER: [number, number] = [55.751244, 37.618423];

const pinIcon = L.divIcon({
  className: 'fox-marker',
  html: `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 39 C7 31 2 22 2 14 C2 6.8 7.8 1 15 1 C22.2 1 28 6.8 28 14 C28 22 23 31 15 39 Z" fill="#f97316" stroke="#18181b" stroke-width="1.5"/><circle cx="15" cy="14" r="5" fill="#fafafa"/></svg>`,
  iconSize: [30, 40],
  iconAnchor: [15, 38],
  popupAnchor: [0, -38],
});

function MapSetup() {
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
  return null;
}

function ClickCatcher({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat, e.latlng.lng),
  });
  return null;
}

interface LocationPickerModalProps {
  onConfirm: (latitude: number, longitude: number) => void;
  onClose: () => void;
}

export default function LocationPickerModal({ onConfirm, onClose }: LocationPickerModalProps) {
  const { t } = useI18n();
  const [point, setPoint] = useState<[number, number] | null>(null);

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#1C212B] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold text-white">{t('push.locationTitle')}</h3>
        <p className="mt-1 text-sm text-zinc-400">{t('push.locationHint')}</p>
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
          <MapContainer center={DEFAULT_CENTER} zoom={10} className="h-[320px] w-full" scrollWheelZoom>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <MapSetup />
            <ClickCatcher onPick={(lat, lng) => setPoint([lat, lng])} />
            {point && <Marker position={point} icon={pinIcon} />}
          </MapContainer>
        </div>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('report.cancel')}</button>
          <button type="button" className="btn-primary" disabled={point === null} onClick={() => point && onConfirm(point[0], point[1])}>{t('push.locationConfirm')}</button>
        </div>
      </div>
    </div>
  );
}
