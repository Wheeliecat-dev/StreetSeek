import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import '@fontsource-variable/overpass';
import './style.css';
import './progress.css';
import App from './App';
import { CrashScreen } from './components/CrashScreen';
import { preloadMap } from './lib/leaflet';
import { listenForClicks } from './lib/sound';

listenForClicks();
// Late enough not to slow down the first page.
addEventListener('load', () => setTimeout(preloadMap, 1500));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashScreen where="app">
      <App />
    </CrashScreen>
  </StrictMode>,
);
