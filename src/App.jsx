import { useState, useEffect, useCallback } from 'react';
import GuessMap from './components/GuessMap.jsx';
import { randomLocation } from './utils/locations.js';
import { distanceKm, scoreFor } from './utils/geo.js';

const TOTAL_ROUNDS = 5;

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
  const [imgError, setImgError] = useState(false);

  const newRound = useCallback(() => {
    setLocation(randomLocation());
    setGuessed(null);
    setDistance(null);
    setRoundScore(null);
    setShowResult(false);
    setImgError(false);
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
          <h1>Game Over</h1>
          <p className="final-score">Total Score: {totalScore} / {TOTAL_ROUNDS * 5000}</p>
          <p>Best Streak: {bestStreak}</p>
          <p>Average: {Math.round(totalScore / TOTAL_ROUNDS)} points/round</p>
          <button className="btn-primary" onClick={restart}>Play Again</button>
        </div>
      </div>
    );
  }

  const satUrl = location
    ? `https://static-maps.yandex.ru/1.x/?ll=${location.lng},${location.lat}&z=16&l=sat&size=650,450`
    : '';

  return (
    <div className="app">
      <header className="topbar">
        <h1>🌍 GeoGuessr Clone</h1>
        <div className="stats">
          <span>Round {round}/{TOTAL_ROUNDS}</span>
          <span>Score: {totalScore}</span>
          <span>Streak: {streak} (best {bestStreak})</span>
        </div>
      </header>

      <main className="game-grid">
        <section className="location-panel">
          <h2>Where is this?</h2>
          <div className="image-wrap">
            {!imgError ? (
              <img
                src={satUrl}
                alt="Mystery location"
                onError={() => setImgError(true)}
                className="location-img"
              />
            ) : (
              <div className="img-fallback">
                <p>Satellite image unavailable.</p>
                <p>Clue: {location?.lat.toFixed(2)}°, {location?.lng.toFixed(2)}° (just kidding — guess!)</p>
              </div>
            )}
          </div>
          <p className="hint">Study the image, then click your guess on the map.</p>
        </section>

        <section className="map-panel">
          <GuessMap onGuess={handleGuess} disabled={showResult} />
        </section>
      </main>

      {showResult && (
        <div className="result-bar">
          <div>
            <strong>{location.name}</strong> — {location.lat.toFixed(3)}°, {location.lng.toFixed(3)}°
          </div>
          <div>
            You guessed {guessed.lat.toFixed(3)}°, {guessed.lng.toFixed(3)}° · Distance: {Math.round(distance)} km ·
            Round score: <strong>{roundScore}</strong>
          </div>
          <button className="btn-primary" onClick={nextRound}>
            {round >= TOTAL_ROUNDS ? 'Finish' : 'Next Round'}
          </button>
        </div>
      )}
    </div>
  );
}