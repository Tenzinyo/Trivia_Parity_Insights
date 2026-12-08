import fetchedQuestions from './questions.json';

export const QUESTIONS = fetchedQuestions;

const CONTINENT_IDS = new Set([
  'asia',
  'europe',
  'africa',
  'south_america',
  'north_america',
  'antarctica',
  'australia',
]);

function matchesSubGenre(qSubGenreId, targetSubGenreId) {
  if (!targetSubGenreId) return true;
  if (targetSubGenreId === 'continents') {
    return qSubGenreId === 'continents' || CONTINENT_IDS.has(qSubGenreId);
  }
  return qSubGenreId === targetSubGenreId;
}

function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

export function getDeckForRound(
  genreId,
  subGenreId,
  difficulty,
  limit = 10,
  regionId = null
) {
  const isGeneralRegion = !regionId || regionId.endsWith('_general');

  // 1. Exact match: genre + continent/subGenre + specific region + difficulty
  if (!isGeneralRegion) {
    const exactRegion = QUESTIONS.filter(
      (q) =>
        q.genreId === genreId &&
        q.subGenreId === subGenreId &&
        q.regionId === regionId &&
        q.difficulty === difficulty
    );
    if (exactRegion.length >= Math.min(limit, 3)) {
      return shuffle(exactRegion).slice(0, limit);
    }

    // 2. Fallback within the same specific region across any difficulty
    const anyDiffRegion = QUESTIONS.filter(
      (q) =>
        q.genreId === genreId &&
        q.subGenreId === subGenreId &&
        q.regionId === regionId
    );
    if (anyDiffRegion.length > 0) {
      return shuffle(anyDiffRegion).slice(0, limit);
    }
  }

  // 3. General Continent match (or 'continents' across all 7 continents)
  const exactContinent = QUESTIONS.filter(
    (q) =>
      q.genreId === genreId &&
      matchesSubGenre(q.subGenreId, subGenreId) &&
      q.difficulty === difficulty
  );
  if (exactContinent.length >= Math.min(limit, 3)) {
    return shuffle(exactContinent).slice(0, limit);
  }

  const continentPool = QUESTIONS.filter(
    (q) => q.genreId === genreId && matchesSubGenre(q.subGenreId, subGenreId)
  );
  if (continentPool.length > 0) {
    return shuffle(continentPool).slice(0, limit);
  }

  // 4. Last-resort fallback: Any question from the active island genre
  return shuffle(QUESTIONS.filter((q) => q.genreId === genreId)).slice(0, limit);
}