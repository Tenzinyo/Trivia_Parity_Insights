export const SUBGENRE_KEYWORDS_BY_GENRE = {
  geography: {
    capitals: ['capital of', 'capital city'],
    flags: ['flag of', 'tricolor', 'banner', 'stars and stripes'],
    rivers_seas: ['river', 'sea', 'strait', 'canal', 'gulf', 'bay', 'nile', 'amazon', 'danube'],
    mountains: ['mount ', 'mountain', 'peak', 'everest', 'andes', 'alps', 'himalayas', 'volcano'],
    oceans: ['ocean', 'pacific', 'atlantic', 'indian ocean', 'arctic', 'coral reef', 'trench'],
    countries: ['country', 'nation', 'border', 'landlocked', 'island nation', 'sovereign'],
    landmarks: ['monument', 'tower', 'statue', 'palace', 'bridge', 'temple', 'ruins'],
    continents: ['continent', 'europe', 'asia', 'africa', 'south america', 'north america', 'antarctica', 'australia'],
  },

  history: {
    wars: ['war', 'battle of', 'wwi', 'wwii', 'world war', 'treaty', 'general', 'revolution', 'invasion'],
    ancient_civilizations: ['rome', 'roman', 'egypt', 'pharaoh', 'greek', 'sparta', 'aztec', 'maya', 'mesopotamia', 'dynasty'],
    people: ['president', 'king', 'queen', 'emperor', 'invented', 'born in', 'assassinated', 'leader'],
    science_history: ['discovered', 'invention', 'patent', 'apollo', 'moon landing', 'industrial revolution'],
    exploration_history: ['explorer', 'expedition', 'voyage', 'columbus', 'magellan', 'circumnavigate'],
    modern_history: ['cold war', 'berlin wall', 'soviet', '20th century', '1990s', 'united nations'],
  },

  sports: {
    soccer: ['fifa', 'world cup', 'premier league', 'striker', 'goalkeeper', 'uefa', 'soccer', 'football club', 'la liga'],
    basketball: ['nba', 'basketball', 'slam dunk', 'three-pointer', 'lakers', 'lebron', 'jordan', 'rebound'],
    baseball: ['mlb', 'baseball', 'home run', 'pitcher', 'world series', 'inning', 'yankees', 'strikeout'],
    tennis: ['wimbledon', 'tennis', 'grand slam', 'federer', 'serena', 'nadal', 'racket', 'us open'],
    golf: ['golf', 'pga', 'masters', 'birdie', 'eagle', 'hole-in-one', 'tiger woods'],
    hockey: ['nhl', 'hockey', 'stanley cup', 'puck', 'hat trick', 'ice rink'],
    olympics: ['olympic', 'gold medal', 'summer games', 'winter games', 'torch'],
    boxing: ['boxing', 'heavyweight', 'knockout', 'muhammad ali', 'tyson', 'ring'],
  },

  nature_mountains: {
    peaks: ['mount ', 'summit', 'everest', 'k2', 'kilimanjaro', 'denali', 'elevation'],
    volcanoes: ['volcano', 'lava', 'magma', 'eruption', 'vesuvius', 'krakatoa', 'caldera'],
    forests: ['forest', 'rainforest', 'jungle', 'amazon', 'woodland', 'canopy'],
    deserts: ['desert', 'sahara', 'gobi', 'mojave', 'atacama', 'arid', 'dune'],
    glaciers: ['glacier', 'ice sheet', 'arctic', 'antarctic', 'permafrost', 'iceberg'],
    biodiversity: ['species', 'mammal', 'reptile', 'bird', 'insect', 'endangered', 'predator', 'habitat'],
  },

  entertainment: {
    movies: ['film', 'movie', 'director', 'oscar', 'academy award', 'actor', 'actress', 'cinema', 'box office'],
    music: ['album', 'song', 'band', 'singer', 'grammy', 'guitar', 'billboard', 'rock', 'pop', 'rapper'],
    tv_shows: ['television', 'tv series', 'sitcom', 'episode', 'season', 'netflix', 'hbo', 'emmy'],
    video_games: ['video game', 'nintendo', 'playstation', 'xbox', 'mario', 'zelda', 'rpg', 'console', 'steam'],
    animation: ['anime', 'manga', 'cartoon', 'pixar', 'disney', 'animated', 'studio ghibli'],
    comics: ['comic', 'marvel', 'dc comics', 'superhero', 'batman', 'spider-man', 'x-men'],
    theater: ['broadway', 'musical', 'play', 'playwright', 'stage', 'opera', 'west end'],
    celebrities: ['celebrity', 'married', 'famous', 'star', 'red carpet', 'hollywood'],
  },

  science_technology: {
    astronomy: ['planet', 'star', 'galaxy', 'nasa', 'moon', 'orbit', 'solar system', 'constellation', 'telescope'],
    chemistry: ['element', 'periodic table', 'atom', 'molecule', 'acid', 'chemical', 'isotope', 'compound'],
    physics: ['newton', 'velocity', 'gravity', 'quantum', 'relativity', 'electron', 'thermodynamics', 'energy'],
    biology: ['cell', 'dna', 'organism', 'evolution', 'bacteria', 'photosynthesis', 'anatomy', 'species'],
    computer_science: ['computer', 'programming', 'software', 'algorithm', 'linux', 'cpu', 'internet', 'code', 'binary'],
    mathematics: ['math', 'equation', 'prime number', 'geometry', 'algebra', 'calculus', 'theorem', 'pi'],
    engineering: ['engine', 'car', 'aircraft', 'rocket', 'bridge', 'invented', 'device', 'gadget', 'manufacturer'],
  },

  arts_culture: {
    visual_arts: ['painting', 'painter', 'canvas', 'sculpture', 'picasso', 'van gogh', 'monet', 'museum', 'mural'],
    literature: ['novel', 'author', 'book', 'poem', 'poet', 'shakespeare', 'chapter', 'fiction', 'trilogy'],
    architecture: ['architect', 'building', 'cathedral', 'gothic', 'skyscraper', 'dome', 'blueprint'],
    music_history: ['symphony', 'composer', 'mozart', 'beethoven', 'bach', 'orchestra', 'sonata'],
    culinary_arts: ['dish', 'cuisine', 'ingredient', 'chef', 'cheese', 'wine', 'recipe', 'spice'],
    cultural_studies: ['tradition', 'festival', 'language', 'myth', 'folklore', 'custom', 'currency'],
  },
};

export function detectSubGenre(genreId, prompt, correctAnswer, defaultSubGenre) {
  const combinedText = `${prompt} ${correctAnswer}`.toLowerCase();
  const genreRules = SUBGENRE_KEYWORDS_BY_GENRE[genreId];

  if (!genreRules) return defaultSubGenre;

  for (const [subGenreId, keywords] of Object.entries(genreRules)) {
    const matched = keywords.some((kw) => {
      // Use word boundaries for short words (<= 4 chars) so 'war' doesn't match 'award'
      if (kw.trim().length <= 4) {
        const regex = new RegExp(`\\b${kw.trim()}\\b`, 'i');
        return regex.test(combinedText);
      }
      return combinedText.includes(kw);
    });

    if (matched) return subGenreId;
  }

  return defaultSubGenre;
}