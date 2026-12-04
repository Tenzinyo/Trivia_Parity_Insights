import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectSubGenre } from './subGenreClassifier.js';

const CATEGORY_MAP = [
  // 1. World Geography
  { opentdbId: 22, genreId: 'geography', defaultSubGenre: 'general' },

  // 2. History
  { opentdbId: 23, genreId: 'history', defaultSubGenre: 'general' },
  { opentdbId: 24, genreId: 'history', defaultSubGenre: 'modern' },
  { opentdbId: 20, genreId: 'history', defaultSubGenre: 'ancient' },

  // 3. Sports Arena
  { opentdbId: 21, genreId: 'sports', defaultSubGenre: 'general' },

  // 4. Nature & Mountains
  { opentdbId: 27, genreId: 'nature_mountains', defaultSubGenre: 'wildlife' },

  // 5. Entertainment
  { opentdbId: 11, genreId: 'entertainment', defaultSubGenre: 'film' },
  { opentdbId: 12, genreId: 'entertainment', defaultSubGenre: 'music' },
  { opentdbId: 13, genreId: 'entertainment', defaultSubGenre: 'film' },
  { opentdbId: 14, genreId: 'entertainment', defaultSubGenre: 'television' },
  { opentdbId: 15, genreId: 'entertainment', defaultSubGenre: 'video_games' },
  { opentdbId: 16, genreId: 'entertainment', defaultSubGenre: 'video_games' },
  { opentdbId: 26, genreId: 'entertainment', defaultSubGenre: 'film' },
  { opentdbId: 29, genreId: 'entertainment', defaultSubGenre: 'animation' },
  { opentdbId: 31, genreId: 'entertainment', defaultSubGenre: 'animation' },
  { opentdbId: 32, genreId: 'entertainment', defaultSubGenre: 'animation' },

  // 6. Science & Technology
  { opentdbId: 17, genreId: 'science_technology', defaultSubGenre: 'biology' },
  { opentdbId: 18, genreId: 'science_technology', defaultSubGenre: 'computers' },
  { opentdbId: 19, genreId: 'science_technology', defaultSubGenre: 'physics_chem' },
  { opentdbId: 28, genreId: 'science_technology', defaultSubGenre: 'inventions' },
  { opentdbId: 30, genreId: 'science_technology', defaultSubGenre: 'inventions' },

  // 7. Arts & Culture
  { opentdbId: 10, genreId: 'arts_culture', defaultSubGenre: 'literature' },
  { opentdbId: 25, genreId: 'arts_culture', defaultSubGenre: 'painting' },
  { opentdbId: 9,  genreId: 'arts_culture', defaultSubGenre: 'general' },
];

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/data/questions.json');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatOpenTdbQuestion(rawItem, index, genreId, defaultSubGenre) {
  const prompt = decodeURIComponent(rawItem.question);
  const correct = decodeURIComponent(rawItem.correct_answer);
  const incorrects = rawItem.incorrect_answers.map((ans) => decodeURIComponent(ans));

  const subGenreId = detectSubGenre(genreId, prompt, correct, defaultSubGenre);
  const options = [correct, ...incorrects].sort(() => Math.random() - 0.5);
  const answerIndex = options.indexOf(correct);

  return {
    id: `${genreId}-${rawItem.difficulty}-${Date.now()}-${index}`,
    genreId,
    subGenreId,
    difficulty: rawItem.difficulty,
    prompt,
    options,
    answerIndex,
    explanation: `Correct answer: ${correct}`,
  };
}

async function fetchCategoryBatch(opentdbId, amount = 50) {
  const url = `https://opentdb.com/api.php?amount=${amount}&category=${opentdbId}&type=multiple&encode=url3986`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();

  // Code 1 = Not enough questions for requested amount -> retry with 10
  if (data.response_code === 1 && amount > 10) {
    await sleep(5500);
    return fetchCategoryBatch(opentdbId, 10);
  }

  // Code 5 = Rate limited -> wait 6s and retry once
  if (data.response_code === 5) {
    console.warn(`Rate limited on ${opentdbId}, waiting 6s...`);
    await sleep(6000);
    return fetchCategoryBatch(opentdbId, amount);
  }

  if (data.response_code !== 0) {
    console.warn(`Skipping category ${opentdbId} (response_code: ${data.response_code})`);
    return [];
  }

  return data.results;
}

async function main() {
  const allQuestions = [];
  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });

  for (const entry of CATEGORY_MAP) {
    console.log(`Fetching ${entry.genreId} (OpenTDB #${entry.opentdbId})...`);
    const rawResults = await fetchCategoryBatch(entry.opentdbId, 25);

    rawResults.forEach((raw, idx) => {
      allQuestions.push(
        formatOpenTdbQuestion(raw, idx, entry.genreId, entry.defaultSubGenre)
      );
    });

    // Save incrementally after every category
    await fs.writeFile(OUT_PATH, JSON.stringify(allQuestions, null, 2), 'utf-8');
    console.log(`  -> Saved ${allQuestions.length} total questions so far.`);

    // Respect OpenTDB 5-second rate limit
    await sleep(5500);
  }

  console.log(`Done! Wrote ${allQuestions.length} questions to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error('Fetch failed:', err.message);
  process.exit(1);
});