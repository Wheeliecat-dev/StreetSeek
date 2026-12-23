import { useState, useEffect, useCallback } from 'react';
import GuessMap from './components/GuessMap.jsx';
import { randomLocation } from './utils/locations.js';
import { distanceKm, scoreFor } from './utils/geo.js';

const TOTAL_ROUNDS = 5;
const GM_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;

export default function App() {
  const [round, setRound] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [location, setLocation] = useState(null);
  const [guessed, setGuessed] = useState(null);
  const [distance, setDistance] = useState(null);
  const [roundScore, setRoundScore] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const newRound = useCallback(() => {
    setLocation(randomLocation());
    setGuessed(null);
    setDistance(null);
    setRoundScore(null);
    setShowResult(false);
  }, []);

  useEffect(() => {
    newRound();
  }, [newRound]);

  const handleGuess = (lat, lng) => {
    if (!location || showResult) return;
    const d = distanceKm(lat, lng, location.lat, location.lng);
    const s = scoreFor(d);
    setGuessed({ lat, lng });
    setDistance(d);
    setRoundScore(s);
    setTotalScore((t) => t + s);
    const good = s >= 3000;
    setStreak((prev) => {
      const next = good ? prev + 1 : 0;
      setBestStreak((b) => Math.max(b, next));
      return next;
    });
    setShowResult(true);
  };

  const nextRound = () => {
    if (round >= TOTAL_ROUNDS) {
      setGameOver(true);
    } else {
      setRound((r) => r + 1);
      newRound();
    }
  };

  const restart = () => {
    setRound(1);
    setTotalScore(0);
    setStreak(0);
    setBestStreak(0);
    setGameOver(false);
    newRound();
  };

  if (gameOver) {
    return (
      <div className="app">
        <div className="final-screen">
          <h1>🏁 Game Over</h1>
          <p className="final-score">Total Score: {totalScore} / {TOTAL_ROUNDS * 5000}</p>
          <p>Best Streak: {bestStreak}</p>
          <p>Average: {Math.round(totalScore / TOTAL_ROUNDS)} points/round</p>
          <button className="btn-primary" onClick={restart}>Play Again</button>
        </div>
      </div>
    );
  }

  const svUrl = location && GM_KEY
    ? `https://www.google.com/maps/embed/v1/streetview?key=${GM_KEY}&location=${location.lat},${location.lng}&fov=90&heading=0&pitch=0`
    : null;

  return (
    <div className="app">
      <header className="topbar">
        <h1>🌍 StreetSeek</h1>
        <div className="stats">
          <span>Round {round}/{TOTAL_ROUNDS}</span>
          <span>Score: {totalScore}</span>
          <span>Streak: {streak} (best {bestStreak})</span>
        </div>
      </header>

      <main className="stage">
        <div className="streetview">
          {svUrl ? (
            <iframe
              title="Street View"
              src={svUrl}
              className="sv-frame"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="sv-fallback">
              <h2>Google Street View API key required</h2>
              <p>Create a key at console.cloud.google.com (Maps Embed API enabled), then add it to <code>.env</code>:</p>
              <pre>VITE_GOOGLE_MAPS_KEY=your_key_here</pre>
              <p>Current mystery location: {location?.lat.toFixed(4)}, {location?.lng.toFixed(4)}</p>
            </div>
          )}
        </div>

        <div className="map-overlay">
          <GuessMap
            onGuess={handleGuess}
            disabled={showResult}
            actualLocation={location}
            guessed={guessed}
            showResult={showResult}
          />
        </div>
      </main>

      {showResult && (
        <div className="result-popup">
          <div className="sparkles" aria-hidden="true">
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} className="sparkle" style={{ '--i': i }} />
            ))}
          </div>
          <div className="result-card">
            <h2>Round {round} Result</h2>
            <p className="points">+{roundScore} points</p>
            <p>Actual: {location.name} ({location.lat.toFixed(3)}, {location.lng.toFixed(3)})</p>
            <p>You: {guessed.lat.toFixed(3)}, {guessed.lng.toFixed(3)} · {Math.round(distance)} km away</p>
            <button className="btn-primary" onClick={nextRound}>
              {round >= TOTAL_ROUNDS ? 'Finish' : 'Next Round'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}