import { create } from 'zustand';

export const useGameStore = create((set) => ({
  // Phases: 'GREETING' -> 'SAILING' -> 'GENRE_HUB' -> 'PLAYING' -> 'SUMMARY'
  phase: 'GREETING',
  selectedGenreId: null,
  selectedSubGenreId: null,
  difficulty: 'easy',
  score: 0,
  mascotMood: 'WAVING',

  sailToGenre: (genreId) =>
    set({
      selectedGenreId: genreId,
      selectedSubGenreId: null,
      phase: 'SAILING',
      mascotMood: 'SAILING',
    }),

  arriveAtGenreHub: () =>
    set({
      phase: 'GENRE_HUB',
      mascotMood: 'IDLE',
    }),

  startTriviaRound: (subGenreId, difficulty) =>
    set({
      selectedSubGenreId: subGenreId,
      difficulty,
      score: 0,
      phase: 'PLAYING',
      mascotMood: 'IDLE',
    }),

  returnToOcean: () =>
    set({
      selectedGenreId: null,
      selectedSubGenreId: null,
      phase: 'GREETING',
      mascotMood: 'WAVING',
    }),
}));