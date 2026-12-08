import { create } from 'zustand';

export const useGameStore = create((set) => ({
  phase: 'GREETING', // 'GREETING' | 'SAILING' | 'GENRE_HUB' | 'PLAYING' | 'SUMMARY'
  selectedGenreId: null,
  selectedSubGenreId: null,
  selectedRegionId: null,
  difficulty: 'easy',
  score: 0,
  mascotMood: 'WAVING', // 'WAVING' | 'IDLE' | 'CHEER' | 'OOPS'
  boatPos: [0, 0, 2],

  sailToGenre: (genreId) =>
    set({
      selectedGenreId: genreId,
      phase: 'SAILING',
      mascotMood: 'IDLE',
    }),

  arriveAtGenreHub: () =>
    set({
      phase: 'GENRE_HUB',
      mascotMood: 'WAVING',
    }),

  startTriviaRound: (subGenreId, difficulty, regionId = null) =>
    set({
      selectedSubGenreId: subGenreId,
      selectedRegionId: regionId,
      difficulty,
      phase: 'PLAYING',
      score: 0,
      mascotMood: 'IDLE',
    }),

  submitAnswer: (isCorrect) =>
    set((state) => ({
      score: isCorrect ? state.score + 100 : state.score,
      mascotMood: isCorrect ? 'CHEER' : 'OOPS',
    })),

  clearMascotMood: () =>
    set({
      mascotMood: 'IDLE',
    }),

  finishRound: () =>
    set({
      phase: 'SUMMARY',
      mascotMood: 'WAVING',
    }),

  returnToOcean: () =>
    set({
      phase: 'GREETING',
      selectedGenreId: null,
      selectedSubGenreId: null,
      selectedRegionId: null,
      mascotMood: 'WAVING',
    }),

  exitGame: () =>
    set({
      phase: 'GREETING',
      selectedGenreId: null,
      selectedSubGenreId: null,
      selectedRegionId: null,
      difficulty: 'easy',
      score: 0,
      mascotMood: 'WAVING',
      boatPos: [0, 0, 2],
    }),
}));