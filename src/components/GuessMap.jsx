import { useEffect, useRef } from 'react';
import L from 'leaflet';

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function GuessMap({ onGuess, disabled }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const guessRef = useRef(null);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(containerRef.current).setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    map.on('click', (e) => {
      if (disabled) return;
      const { lat, lng } = e.latlng;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { icon: markerIcon }).addTo(map);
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
        <button onClick={handleReset} disabled={disabled} className="btn-secondary">Reset Pin</button>
        <button onClick={handleGuess} disabled={disabled} className="btn-primary">Make Guess</button>
      </div>
    </div>
  );
}