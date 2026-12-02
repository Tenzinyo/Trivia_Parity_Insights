import { detectSubGenre } from './subGenreClassifier.js';

function formatOpenTdbQuestion(rawItem, index, genreId, defaultSubGenre) {
  const prompt = decodeURIComponent(rawItem.question);
  const correct = decodeURIComponent(rawItem.correct_answer);
  const incorrects = rawItem.incorrect_answers.map((ans) => decodeURIComponent(ans));

  const subGenreId = detectSubGenre(genreId, prompt, correct, defaultSubGenre);

  // Shuffle options and track the new index of `correct`
  const options = [correct, ...incorrects].sort(() => Math.random() - 0.5);
  const answerIndex = options.indexOf(correct);

  return {
    id: `${genreId}-${rawItem.difficulty}-${index}`,
    genreId,
    subGenreId,
    difficulty: rawItem.difficulty,
    prompt,
    options,
    answerIndex,
    explanation: `Correct answer: ${correct}`,
  };
}