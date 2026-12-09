import fetchedQuestions from './questions.json';
import fetchedQuestions from './questions.json';

function deduplicateQuestions(rawQuestions) {
  const seenPrompts = new Set();
  const seenIds = new Set();
  const unique = [];

  for (const q of rawQuestions) {
    if (!q || !q.prompt) continue;
    const normalizedPrompt = q.prompt.trim().toLowerCase();
    if (seenPrompts.has(normalizedPrompt)) continue;
    if (q.id && seenIds.has(q.id)) continue;

    seenPrompts.add(normalizedPrompt);
    if (q.id) seenIds.add(q.id);
    unique.push(q);
  }

  return unique;
}

export const QUESTIONS = deduplicateQuestions(fetchedQuestions);

const CONTINENT_IDS = new Set([
  'asia',
  'europe',
  'africa',
  'south_america',
  'north_america',
  'antarctica',
  'australia',
]);

const SEEN_STORAGE_KEY = 'trivia_session_seen_ids';


function getSessionSeenSet() {
  try {
    const raw = sessionStorage.getItem(SEEN_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function recordSessionSeen(questions) {
  try {
    const seen = getSessionSeenSet();
    for (const q of questions) {
      const key = q.id || q.prompt;
      if (key) seen.add(key);
    }
    sessionStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...seen]));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}



export function resetSessionSeenQuestions() {
  try {
    sessionStorage.removeItem(SEEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function matchesSubGenre(qSubGenreId, targetSubGenreId) {
  if (!targetSubGenreId) return true;
  if (targetSubGenreId === 'continents') {
    return qSubGenreId === 'continents' || CONTINENT_IDS.has(qSubGenreId);
  }
  return qSubGenreId === targetSubGenreId;
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickWithoutSessionRepeats(pool, limit) {
  const seen = getSessionSeenSet();
  const uniqueByPrompt = [];
  const seenInPool = new Set();

  for (const q of pool) {
    const key = q.id || q.prompt;
    if (!key || seenInPool.has(key)) continue;
    seenInPool.add(key);
    uniqueByPrompt.push(q);
  }

  const unseen = uniqueByPrompt.filter((q) => !seen.has(q.id || q.prompt));
  const alreadySeen = uniqueByPrompt.filter((q) => seen.has(q.id || q.prompt));

  let selected;
  if (unseen.length >= limit) {
    selected = shuffle(unseen).slice(0, limit);
  } else {
    // Serve all unseen questions first, then pad from older rounds if needed
    selected = [...shuffle(unseen), ...shuffle(alreadySeen)].slice(0, limit);
  }

  recordSessionSeen(selected);
  return selected;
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
    if (exactRegion.length >= limit) {
      return pickWithoutSessionRepeats(exactRegion, limit);
    }

    // 2. Fallback within the same specific region across any difficulty
    const anyDiffRegion = QUESTIONS.filter(
      (q) =>
        q.genreId === genreId &&
        q.subGenreId === subGenreId &&
        q.regionId === regionId
    );
    if (anyDiffRegion.length > 0) {
      return pickWithoutSessionRepeats(anyDiffRegion, limit);
    }
  }

  // 3. General Continent match (or 'continents' across all 7 continents)
  const exactContinent = QUESTIONS.filter(
    (q) =>
      q.genreId === genreId &&
      matchesSubGenre(q.subGenreId, subGenreId) &&
      q.difficulty === difficulty
  );
  if (exactContinent.length >= limit) {
    return pickWithoutSessionRepeats(exactContinent, limit);
  }

  const continentPool = QUESTIONS.filter(
    (q) => q.genreId === genreId && matchesSubGenre(q.subGenreId, subGenreId)
  );
  if (continentPool.length > 0) {
    return pickWithoutSessionRepeats(continentPool, limit);
  }

  // 4. Last-resort fallback: ONLY when no specific continent/sub-genre was selected
  if (!subGenreId || subGenreId === 'continents') {
    const genrePool = QUESTIONS.filter((q) => q.genreId === genreId);
    return pickWithoutSessionRepeats(genrePool, limit);
  }

  return [];
}