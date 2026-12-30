import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// All here, in a fixed order: pages load apart, and their styles would otherwise land in the order of the visit.
import './account-menu.css';
import './character.css';
import './flair.css';
import './badges.css';
import 'leaflet/dist/leaflet.css';
import '@fontsource-variable/overpass';
import './style.css';
import './progress.css';
import './quiz.css';
import './arena.css';
import './boards.css';
import './friends.css';
import './help.css';
import './stats.css';
import './home.css';
// Reads the address before the pages do.
import './lib/androidApp';
import App from './App';
import { CrashScreen } from './components/CrashScreen';
import { listenForClicks } from './lib/sound';
import { preloadPages } from './pages';

listenForClicks();
// Late enough not to slow down the first page.
addEventListener('load', () => setTimeout(() => {
  preloadPages();
  // Only for the page that says there is no connection. While developing it would get in the way.
  if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {});
  // Without it, createMap tries again and has its own fallback.
  import('./lib/leaflet').then(({ preloadMap }) => preloadMap()).catch(() => {});
}, 1500));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashScreen where="app">
      <App />
    </CrashScreen>
  </StrictMode>,
);
