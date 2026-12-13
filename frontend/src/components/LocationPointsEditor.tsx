import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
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

function MapMarkers({ points }: { points: UserLocation[] }) {
  const map = useMap();
  const [mapReady, setMapReady] = useState(false);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    setMapReady(true);
  }, [map]);

  useEffect(() => {
    if (!mapReady) return;
    const layer = L.layerGroup().addTo(map);
    layerRef.current = layer;
    return () => {
      layer.remove();
      layerRef.current = null;
    };
  }, [map, mapReady]);

  useEffect(() => {
    if (!mapReady) return;
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    const coords: [number, number][] = [];
    points.forEach((raw) => {
      const p = raw as UserLocation & { lat?: unknown; lng?: unknown };
      const lat = Number(p.latitude ?? p.lat);
      const lng = Number(p.longitude ?? p.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        L.marker([lat, lng], { icon: pinIcon }).addTo(layer);
        coords.push([lat, lng]);
      }
    });
    if (coords.length === 1) {
      map.setView(coords[0], 14);
    } else if (coords.length > 1) {
      map.fitBounds(L.latLngBounds(coords).pad(0.25), { maxZoom: 15 });
    }
  }, [map, mapReady, points]);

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
  return `${Number(p.latitude).toFixed(6)},${Number(p.longitude).toFixed(6)}`;
}

function normalizePoints(list: unknown): UserLocation[] {
  if (!Array.isArray(list)) return [];
  return list.map((p) => ({
    latitude: Number(p.latitude ?? p.lat),
    longitude: Number(p.longitude ?? p.lng),
  }));
}

export default function LocationPointsEditor({ points, onChange }: LocationPointsEditorProps) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [safePoints, setSafePoints] = useState<UserLocation[]>(() =>
    Array.isArray(points) ? points : [],
  );

  useEffect(() => {
    const incoming = normalizePoints(points);
    setSafePoints((prev) => {
      if (
        prev.length === incoming.length &&
        prev.every((p, i) => p.latitude === incoming[i].latitude && p.longitude === incoming[i].longitude)
      ) {
        return prev;
      }
      return incoming;
    });
  }, [points]);

  const full = safePoints.length >= MAX_LOCATION_POINTS;

  useEffect(() => {
    let cancelled = false;
    safePoints.forEach((p) => {
      const key = pointKey(p);
      if (labels[key] !== undefined) return;
      void reverseGeocodeStreet(Number(p.latitude), Number(p.longitude)).then((street) => {
        if (cancelled) return;
        setLabels((prev) => ({
          ...prev,
          [key]: street ?? `${Number(p.latitude).toFixed(5)}, ${Number(p.longitude).toFixed(5)}`,
        }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [safePoints, labels]);

  function updatePoints(next: UserLocation[]) {
    setSafePoints(next);
    onChange(next);
  }

  function addPoint(lat: number, lng: number) {
    if (full) return;
    updatePoints([...safePoints, { latitude: lat, longitude: lng }]);
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <MapContainer
          center={safePoints.length ? [safePoints[0].latitude, safePoints[0].longitude] : DEFAULT_CENTER}
          zoom={safePoints.length ? 10 : 4}
          className="h-[320px] w-full"
          scrollWheelZoom
        >
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapSetup />
          <MapMarkers points={safePoints} />
          <ClickCatcher onPick={addPoint} disabled={full} />
        </MapContainer>
      </div>

      <p className="text-sm text-zinc-400">
        {safePoints.length} / {MAX_LOCATION_POINTS}
      </p>

      {safePoints.length > 0 && (
        <div className="space-y-2">
          {safePoints.map((p, index) => (
            <div key={pointKey(p)} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#161A23] px-4 py-2.5">
              <span className="truncate text-sm text-zinc-200">
                📍 {labels[pointKey(p)] ?? `${Number(p.latitude).toFixed(5)}, ${Number(p.longitude).toFixed(5)}`}
              </span>
              <button
                type="button"
                onClick={() => updatePoints(safePoints.filter((_, i) => i !== index))}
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
