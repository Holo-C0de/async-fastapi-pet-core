import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Pet } from '../types';

interface PetsMapProps {
  pets: Pet[];
  onOpenPet: (pet: Pet) => void;
}

interface MarkerPet {
  id: number;
  name: string;
  street: string;
  lat: number;
  lng: number;
}

function buildHtml(markers: MarkerPet[]): string {
  const data = JSON.stringify(markers).replace(/</g, '\\u003c');
  return `
<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; }
    #map { background: #FFFFFF; }
    .leaflet-attribution-flag,
    .leaflet-control-attribution a[href="https://leafletjs.com"] { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var pets = ${data};
    var map = L.map('map');
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var points = pets.map(function (p) { return [p.lat, p.lng]; });
    if (points.length === 1) {
      map.setView(points[0], 15);
    } else if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points).pad(0.25), { maxZoom: 15 });
    } else {
      map.setView([55.751244, 37.618423], 10);
    }
    var icon = L.divIcon({
      className: 'pet-marker',
      html: '<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 39 C7 31 2 22 2 14 C2 6.8 7.8 1 15 1 C22.2 1 28 6.8 28 14 C28 22 23 31 15 39 Z" fill="#E11D48" stroke="#18181b" stroke-width="1.5"/><circle cx="15" cy="14" r="5" fill="#0F172A"/></svg>',
      iconSize: [30, 40],
      iconAnchor: [15, 38],
      popupAnchor: [0, -38]
    });
    pets.forEach(function (p) {
      var marker = L.marker([p.lat, p.lng], { icon: icon }).addTo(map);
      marker.bindPopup(
        '<b>' + p.name + '</b>' + (p.street ? '<br/>' + p.street : '')
      );
      marker.on('click', function () {
        window.ReactNativeWebView.postMessage(JSON.stringify({ petId: p.id }));
      });
    });
  </script>
</body>
</html>
`;
}

export default function PetsMap({ pets, onOpenPet }: PetsMapProps) {
  const markers = useMemo<MarkerPet[]>(
    () =>
      pets
        .filter((p) => p.latitude !== null && p.longitude !== null)
        .map((p) => ({
          id: p.id,
          name: p.name ?? 'Без имени',
          street: p.street ?? '',
          lat: p.latitude as number,
          lng: p.longitude as number,
        })),
    [pets],
  );
  const html = useMemo(() => buildHtml(markers), [markers]);

  return (
    <View style={styles.wrapper}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data) as { petId?: number };
            if (typeof data.petId !== 'number') return;
            const pet = pets.find((p) => p.id === data.petId);
            if (pet) onOpenPet(pet);
          } catch {
            // ignore malformed messages
          }
        }}
        style={styles.map}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 420,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
  },
  map: { flex: 1 },
});
