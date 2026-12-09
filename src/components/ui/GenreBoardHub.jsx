import { useState, useEffect } from 'react';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';
import { CONTINENT_REGIONS } from '../../data/geographyRegions';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'genius'];

export function GenreBoardHub() {
  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const startTriviaRound = useGameStore((s) => s.startTriviaRound);
  const returnToOcean = useGameStore((s) => s.returnToOcean);

  const [pickedSubGenre, setPickedSubGenre] = useState(null);
  const [pickedRegion, setPickedRegion] = useState(null);
  const [pickedDifficulty, setPickedDifficulty] = useState('easy');

  // Clear stale sub-genre and region selections whenever switching islands
  useEffect(() => {
    setPickedSubGenre(null);
    setPickedRegion(null);
  }, [selectedGenreId]);

  if (phase !== 'GENRE_HUB') return null;

  const genre = GENRES.find((g) => g.id === selectedGenreId);
  if (!genre) return null;

  const activeContinent =
    selectedGenreId === 'geography' && pickedSubGenre
      ? CONTINENT_REGIONS[pickedSubGenre]
      : null;

  function handlePickSubGenre(subId) {
    setPickedSubGenre(subId);
    const continentConfig =
      selectedGenreId === 'geography' ? CONTINENT_REGIONS[subId] : null;
    setPickedRegion(continentConfig ? continentConfig.regions[0].id : null);
  }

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
            setPickedRegion(null);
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
              onClick={() => handlePickSubGenre(sub.id)}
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

      {/* Regional Sub-Stops when a Continent is Selected */}
      {activeContinent && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '8px',
            border: `1.5px dashed ${genre.boardTheme.border}`,
            backgroundColor: 'rgba(255, 255, 255, 0.45)',
          }}
        >
          <div style={{ fontSize: '0.82rem', fontWeight: 'bold', marginBottom: '8px' }}>
            {activeContinent.label} — Choose Region:
          </div>
          <div className="route-map" style={{ gap: '6px' }}>
            {activeContinent.regions.map((reg) => {
              const isRegionSelected = pickedRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  onClick={() => setPickedRegion(reg.id)}
                  style={{
                    fontSize: '0.82rem',
                    padding: '5px 10px',
                    borderColor: isRegionSelected ? genre.boardTheme.accent : genre.boardTheme.border,
                    backgroundColor: isRegionSelected ? genre.boardTheme.accent : 'rgba(255, 255, 255, 0.9)',
                    color: isRegionSelected ? '#ffffff' : genre.boardTheme.accent,
                    fontWeight: isRegionSelected ? 'bold' : 'normal',
                  }}
                >
                  <span>🧭</span>
                  <span>{reg.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
        onClick={() => startTriviaRound(pickedSubGenre, pickedDifficulty, pickedRegion)}
      >
        Depart on Trivia Route
      </button>
    </div>
  );
}