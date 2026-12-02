import { useState } from 'react';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'genius'];

export function GenreBoardHub() {
  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const startTriviaRound = useGameStore((s) => s.startTriviaRound);
  const returnToOcean = useGameStore((s) => s.returnToOcean);

  const [pickedSubGenre, setPickedSubGenre] = useState(null);
  const [pickedDifficulty, setPickedDifficulty] = useState('easy');

  if (phase !== 'GENRE_HUB') return null;

  const genre = GENRES.find((g) => g.id === selectedGenreId);
  if (!genre) return null;

  return (
    <div
      className="board-overlay"
      style={{
        backgroundColor: genre.boardTheme.bg,
        borderColor: genre.boardTheme.border,
        color: genre.boardTheme.accent,
      }}
    >
      <header>
        <h1>{genre.label} — Route Map</h1>
        <button
          onClick={() => {
            setPickedSubGenre(null);
            returnToOcean();
          }}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: `2px solid ${genre.boardTheme.border}`,
            background: 'transparent',
            color: genre.boardTheme.accent,
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          ← Sail Back to Ocean
        </button>
      </header>

      {/* Ticket to Ride Sub-Genre Route Stops */}
      <div className="route-map">
        {genre.subGenres.map((sub) => {
          const isSelected = pickedSubGenre === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => setPickedSubGenre(sub.id)}
              style={{
                borderColor: isSelected ? genre.boardTheme.accent : genre.boardTheme.border,
                backgroundColor: isSelected ? genre.boardTheme.accent : 'rgba(255, 255, 255, 0.8)',
                color: isSelected ? '#ffffff' : genre.boardTheme.accent,
                fontWeight: isSelected ? 'bold' : 'normal',
              }}
            >
              <span>🚂</span>
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* Difficulty Ticket Stubs */}
      <div className="difficulty-tickets">
        {DIFFICULTIES.map((diff) => (
          <button
            key={diff}
            data-active={pickedDifficulty === diff}
            onClick={() => setPickedDifficulty(diff)}
          >
            {diff.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        className="launch-btn"
        disabled={!pickedSubGenre}
        onClick={() => startTriviaRound(pickedSubGenre, pickedDifficulty)}
      >
        Depart on Trivia Route
      </button>
    </div>
  );
}