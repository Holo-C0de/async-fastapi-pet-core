import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface MapPickerProps {
  initialLatitude?: number;
  initialLongitude?: number;
  onPick: (latitude: number, longitude: number) => void;
}

const DEFAULT_LAT = 55.751244;
const DEFAULT_LNG = 37.618423;

const MAP_HTML = (lat: number, lng: number, hasMarker: boolean) => `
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
    var map = L.map('map').setView([${lat}, ${lng}], 13);
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var marker = ${hasMarker ? `L.marker([${lat}, ${lng}]).addTo(map);` : 'null;'}
    map.on('click', function (event) {
      var latlng = event.latlng;
      if (marker) { map.removeLayer(marker); }
      marker = L.marker(latlng).addTo(map);
      window.ReactNativeWebView.postMessage(JSON.stringify({
        lat: latlng.lat, lng: latlng.lng
      }));
    });
  </script>
</body>
</html>
`;

export default function MapPicker({ initialLatitude, initialLongitude, onPick }: MapPickerProps) {
  const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(
    initialLatitude !== undefined && initialLongitude !== undefined
      ? { lat: initialLatitude, lng: initialLongitude }
      : null,
  );
  const lat = marker?.lat ?? initialLatitude ?? DEFAULT_LAT;
  const lng = marker?.lng ?? initialLongitude ?? DEFAULT_LNG;

  return (
    <View style={styles.wrapper}>
      <WebView
        originWhitelist={['*']}
        source={{ html: MAP_HTML(lat, lng, marker !== null) }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
            setMarker(data);
            onPick(data.lat, data.lng);
          } catch {
            // ignore malformed messages
          }
        }}
        style={styles.map}
      />
      {marker !== null && (
        <TouchableOpacity
          style={styles.overlay}
          onPress={() => onPick(marker.lat, marker.lng)}
        >
          <Text style={styles.overlayText}>
            Точка: {marker.lat.toFixed(5)}, {marker.lng.toFixed(5)}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { height: 280, borderRadius: 12, overflow: 'hidden' },
  map: { flex: 1 },
  overlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(18,21,28,0.85)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  overlayText: { color: '#0F172A', fontSize: 12 },
});
