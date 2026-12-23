import { useEffect, useRef } from 'react';
import L from 'leaflet';

const guessIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const actualIcon = L.divIcon({
  className: 'actual-marker',
  html: '<div style="background:#ef4444;width:16px;height:16px;border-radius:50%;border:2px solid white;box-shadow:0 0 6px #000"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export default function GuessMap({ onGuess, disabled, actualLocation, guessed, showResult }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const guessRef = useRef(null);
  const layersRef = useRef([]);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true }).setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OSM',
      maxZoom: 18,
    }).addTo(map);

    map.on('click', (e) => {
      if (disabled) return;
      const { lat, lng } = e.latlng;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { icon: guessIcon }).addTo(map);
      }
      guessRef.current = { lat, lng };
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [disabled]);

  // Draw result: actual marker + line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // clear previous result layers
    layersRef.current.forEach((l) => map.removeLayer(l));
    layersRef.current = [];

    if (showResult && actualLocation && guessed) {
      const aMarker = L.marker([actualLocation.lat, actualLocation.lng], { icon: actualIcon }).addTo(map);
      const line = L.polyline(
        [[guessed.lat, guessed.lng], [actualLocation.lat, actualLocation.lng]],
        { color: '#f59e0b', weight: 3, dashArray: '6 6' }
      ).addTo(map);
      layersRef.current.push(aMarker, line);
      const bounds = L.latLngBounds([
        [guessed.lat, guessed.lng],
        [actualLocation.lat, actualLocation.lng],
      ]);
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 6 });
    }
  }, [showResult, actualLocation, guessed]);

  // reset pin on new round
  useEffect(() => {
    if (!showResult && markerRef.current && mapRef.current) {
      // keep user pin? reset for new round
    }
  }, [showResult]);

  const handleGuess = () => {
    if (guessRef.current && onGuess) onGuess(guessRef.current.lat, guessRef.current.lng);
  };

  const handleReset = () => {
    if (markerRef.current && mapRef.current) {
      mapRef.current.removeLayer(markerRef.current);
      markerRef.current = null;
      guessRef.current = null;
    }
  };

  return (
    <div className="guess-map">
      <div ref={containerRef} className="map-container" />
      <div className="map-actions">
        <button onClick={handleReset} disabled={disabled} className="btn-secondary">Reset</button>
        <button onClick={handleGuess} disabled={disabled} className="btn-primary">Guess</button>
      </div>
    </div>
  );
}