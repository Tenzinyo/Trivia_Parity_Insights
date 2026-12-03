import fetchedQuestions from './questions.json';

export const QUESTIONS = fetchedQuestions;

// Add the helper function right here (above getDeckForRound):
function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

export function getDeckForRound(genreId, subGenreId, difficulty, limit = 10) {
  // 1. Exact match (island genre + sub-genre + difficulty)
  const exact = QUESTIONS.filter(
    (q) => q.genreId === genreId && q.subGenreId === subGenreId && q.difficulty === difficulty
  );
  if (exact.length >= 5) return shuffle(exact).slice(0, limit);

  // 2. Fallback: Same genre + sub-genre across any difficulty
  const subGenrePool = QUESTIONS.filter(
    (q) => q.genreId === genreId && q.subGenreId === subGenreId
  );
  if (subGenrePool.length >= 5) return shuffle(subGenrePool).slice(0, limit);

  // 3. Fallback: Any question from the active island genre
  return shuffle(QUESTIONS.filter((q) => q.genreId === genreId)).slice(0, limit);
}