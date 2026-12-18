
import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  WebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

interface OpenStreetMapPickerProps {
  latitude: number;
  longitude: number;
  onSelectCoordinates: (lat: number, lng: number) => void;
}

export function OpenStreetMapPicker({
  latitude,
  longitude,
  onSelectCoordinates,
}: OpenStreetMapPickerProps) {
  const html = useMemo(
    () => `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      font-family: system-ui, sans-serif;
    }

    .hint {
      position: fixed;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 999;
      background: rgba(15,23,42,0.85);
      color: #fff;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 11px;
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="hint">Tap map or drag blue pin to set delivery point</div>

  <script>
    const map = L.map('map').setView([${latitude}, ${longitude}], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const marker = L.marker(
      [${latitude}, ${longitude}],
      { draggable: true }
    ).addTo(map);

    function emit(latlng) {
      const msg = JSON.stringify({
        lat: latlng.lat,
        lng: latlng.lng
      });

      if (
        window.ReactNativeWebView &&
        window.ReactNativeWebView.postMessage
      ) {
        window.ReactNativeWebView.postMessage(msg);
      }
    }

    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      emit(e.latlng);
    });

    marker.on('dragend', function() {
      emit(marker.getLatLng());
    });
  </script>
</body>
</html>`,
    [latitude, longitude]
  );

  function handleMessage(event: WebViewMessageEvent) {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as {
        lat?: number;
        lng?: number;
      };

      if (
        typeof parsed.lat === 'number' &&
        typeof parsed.lng === 'number'
      ) {
        onSelectCoordinates(parsed.lat, parsed.lng);
      }
    } catch {
      // Ignore malformed messages
    }
  }

  if (Platform.OS === 'web') {
    const osmEmbedUrl =
      `https://www.openstreetmap.org/export/embed.html?bbox=` +
      `${longitude - 0.01}%2C${latitude - 0.01}%2C` +
      `${longitude + 0.01}%2C${latitude + 0.01}` +
      `&layer=mapnik&marker=${latitude}%2C${longitude}`;

    return (
      <View style={styles.container}>
        <iframe
          title="OpenStreetMap"
          src={osmEmbedUrl}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
          }}
        />
      </View>
    );
  }

  const MapWebView = WebView as React.ComponentType<WebViewProps>;

  return (
    <View style={styles.container}>
      <MapWebView
        source={{ html }}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 250,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
  },
});
