import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import '@fontsource-variable/overpass';
import './style.css';
import './progress.css';
import App from './App';
import { listenForClicks } from './lib/sound';

listenForClicks();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
