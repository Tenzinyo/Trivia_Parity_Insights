import { useState, useMemo } from 'react';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';
import { getDeckForRound } from '../../data/questions';

export function TriviaCard() {
  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const selectedSubGenreId = useGameStore((s) => s.selectedSubGenreId);
  const difficulty = useGameStore((s) => s.difficulty);
  const score = useGameStore((s) => s.score);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const clearMascotMood = useGameStore((s) => s.clearMascotMood);
  const finishRound = useGameStore((s) => s.finishRound);
  const returnToOcean = useGameStore((s) => s.returnToOcean);
  const exitGame = useGameStore((s) => s.exitGame);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState(null);

  const selectedRegionId = useGameStore((s) => s.selectedRegionId);

  const genre = GENRES.find((g) => g.id === selectedGenreId); 
  const deck = useMemo(() => {
    if (phase !== 'PLAYING' && phase !== 'SUMMARY') return [];
    return getDeckForRound(
      selectedGenreId,
      selectedSubGenreId,
      difficulty,
      10,
      selectedRegionId
    );
  }, [phase, selectedGenreId, selectedSubGenreId, difficulty, selectedRegionId]);

  

  if (phase !== 'PLAYING' && phase !== 'SUMMARY') return null;
  if (!genre) return null;

  const handleResetLocalState = () => {
    setCurrentIndex(0);
    setPickedOption(null);
  };

  if (phase === 'SUMMARY') {
    return (
      <div
        className="trivia-modal"
        style={{
          backgroundColor: genre.boardTheme.bg,
          borderColor: genre.boardTheme.border,
          color: genre.boardTheme.accent,
          textAlign: 'center',
        }}
      >
        <h2>Route Complete!</h2>
        <p style={{ fontSize: '1.25rem', margin: '16px 0' }}>
          Final Score: <strong>{score}</strong> / {deck.length * 100}
        </p>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="launch-btn"
            onClick={() => {
              handleResetLocalState();
              returnToOcean();
            }}
          >
            Sail to Next Island
          </button>

          <button
            onClick={() => {
              handleResetLocalState();
              exitGame();
            }}
            style={{
              padding: '14px 28px',
              fontSize: '1.05rem',
              fontWeight: 'bold',
              borderRadius: '999px',
              border: `2px solid ${genre.boardTheme.border}`,
              background: 'transparent',
              color: genre.boardTheme.accent,
              cursor: 'pointer',
            }}
          >
            Exit Game
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = deck[currentIndex];
  if (!currentQuestion) return null;

  const handleSelect = (idx) => {
    if (pickedOption !== null) return;
    setPickedOption(idx);

    const isCorrect = idx === currentQuestion.answerIndex;
    submitAnswer(isCorrect);

    setTimeout(() => {
      clearMascotMood();
      setPickedOption(null);

      if (currentIndex + 1 < deck.length) {
        setCurrentIndex(currentIndex + 1);
      } else {
        finishRound();
      }
    }, 1200);
  };

  return (
    <div
      className="trivia-modal"
      style={{
        backgroundColor: genre.boardTheme.bg,
        borderColor: genre.boardTheme.border,
        color: genre.boardTheme.accent,
      }}
    >
      <div className="trivia-header" style={{ alignItems: 'center' }}>
        <span>
          Question {currentIndex + 1} / {deck.length}
        </span>
        <span>Score: {score}</span>
        <button
          onClick={() => {
            handleResetLocalState();
            exitGame();
          }}
          style={{
            padding: '4px 12px',
            borderRadius: '6px',
            border: `1.5px solid ${genre.boardTheme.border}`,
            background: 'transparent',
            color: genre.boardTheme.accent,
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Exit
        </button>
      </div>

      <h3>{currentQuestion.prompt}</h3>

      <div className="options-grid">
        {currentQuestion.options.map((option, idx) => {
          let bg = 'rgba(255, 255, 255, 0.85)';
          if (pickedOption !== null) {
            if (idx === currentQuestion.answerIndex) bg = '#86efac';
            else if (idx === pickedOption) bg = '#fca5a5';
          }

          return (
            <button
              key={`${currentQuestion.id}-${idx}`}
              onClick={() => handleSelect(idx)}
              disabled={pickedOption !== null}
              style={{ backgroundColor: bg }}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}