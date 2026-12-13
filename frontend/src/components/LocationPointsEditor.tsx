import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { reverseGeocodeStreet } from '../lib/geo';
import type { UserLocation } from '../types';

export const MAX_LOCATION_POINTS = 6;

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
  useEffect(() => {
    map.attributionControl.setPrefix(false);
    return () => {
      map.remove();
    };
  }, [map]);
  return null;
}

function ClickCatcher({
  onPick,
  disabled,
}: {
  onPick: (lat: number, lng: number) => void;
  disabled: boolean;
}) {
  useMapEvents({
    click: (e) => {
      if (!disabled) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface LocationPointsEditorProps {
  points: UserLocation[];
  onChange: (points: UserLocation[]) => void;
}

function pointKey(p: UserLocation): string {
  return `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`;
}

export default function LocationPointsEditor({ points, onChange }: LocationPointsEditorProps) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const full = points.length >= MAX_LOCATION_POINTS;

  useEffect(() => {
    let cancelled = false;
    points.forEach((p) => {
      const key = pointKey(p);
      if (labels[key] !== undefined) return;
      void reverseGeocodeStreet(p.latitude, p.longitude).then((street) => {
        if (cancelled) return;
        setLabels((prev) => ({
          ...prev,
          [key]: street ?? `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`,
        }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [points, labels]);

  function addPoint(lat: number, lng: number) {
    if (full) return;
    onChange([...points, { latitude: lat, longitude: lng }]);
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <MapContainer
          center={points.length ? [points[0].latitude, points[0].longitude] : DEFAULT_CENTER}
          zoom={points.length ? 10 : 4}
          className="h-[320px] w-full"
          scrollWheelZoom
        >
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapSetup />
          <ClickCatcher onPick={addPoint} disabled={full} />
          {points.map((p) => (
            <Marker key={pointKey(p)} position={[p.latitude, p.longitude]} icon={pinIcon} />
          ))}
        </MapContainer>
      </div>

      <p className="text-sm text-zinc-400">
        {points.length} / {MAX_LOCATION_POINTS}
      </p>

      {points.length > 0 && (
        <div className="space-y-2">
          {points.map((p, index) => (
            <div key={pointKey(p)} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#161A23] px-4 py-2.5">
              <span className="truncate text-sm text-zinc-200">
                📍 {labels[pointKey(p)] ?? `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`}
              </span>
              <button
                type="button"
                onClick={() => onChange(points.filter((_, i) => i !== index))}
                className="shrink-0 text-sm font-semibold text-red-400 transition-colors hover:text-red-300"
                aria-label="✕"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
