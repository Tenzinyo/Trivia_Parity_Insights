export const SUBGENRE_KEYWORDS_BY_GENRE = {
  geography: {
    capitals: ['capital of', 'capital city'],
    continents: ['continent', 'europe', 'asia', 'africa', 'south america', 'north america', 'antarctica', 'australia', 'oceania'],
    rivers_seas: ['river', 'lake', 'sea', 'ocean', 'strait', 'canal', 'gulf', 'bay', 'nile', 'amazon', 'danube', 'pacific', 'atlantic'],
    landmarks: ['monument', 'tower', 'statue', 'palace', 'bridge', 'temple', 'ruins', 'mount ', 'mountain', 'everest', 'andes', 'alps', 'himalayas', 'volcano'],
    flags_borders: ['flag of', 'tricolor', 'banner', 'stars and stripes', 'border', 'landlocked', 'island nation', 'sovereign', 'currency'],
  },

  history: {
    ancient: ['rome', 'roman', 'egypt', 'pharaoh', 'greek', 'sparta', 'aztec', 'maya', 'mesopotamia', 'dynasty', 'ancient', 'bc', 'bce'],
    medieval: ['medieval', 'middle ages', 'knight', 'feudal', 'crusade', 'empire', 'emperor', 'ottoman', 'viking', 'king', 'queen', 'monarch'],
    modern: ['wwi', 'wwii', 'world war', 'cold war', 'berlin wall', 'soviet', '20th century', '1990s', 'united nations', 'treaty'],
    us_history: ['president', 'american', 'united states', 'civil war', 'declaration of independence', 'constitution', 'lincoln', 'washington', 'confederate'],
    explorers: ['explorer', 'expedition', 'voyage', 'columbus', 'magellan', 'circumnavigate', 'revolution', 'conquistador', 'discovered'],
  },

  sports: {
    soccer: ['fifa', 'world cup', 'premier league', 'striker', 'goalkeeper', 'uefa', 'soccer', 'football club', 'la liga', 'bundesliga', 'serie a', 'messi', 'ronaldo'],
    basketball: ['nba', 'basketball', 'slam dunk', 'three-pointer', 'lakers', 'celtics', 'lebron', 'jordan', 'rebound', 'fiba'],
    olympics: ['olympic', 'olympics', 'gold medal', 'summer games', 'winter games', 'torch', 'decathlon', 'marathon'],
    tennis_golf: ['wimbledon', 'tennis', 'grand slam', 'federer', 'serena', 'nadal', 'racket', 'us open', 'golf', 'pga', 'masters', 'birdie', 'hole-in-one', 'tiger woods'],
    motorsport: ['formula 1', 'f1', 'nascar', 'grand prix', 'indy 500', 'motogp', 'le mans', 'ferrari', 'verstappen', 'hamilton', 'racing', 'driver'],
  },

  nature_mountains: {
    peaks: ['mount ', 'mountain', 'summit', 'everest', 'k2', 'kilimanjaro', 'denali', 'elevation', 'alps', 'andes', 'himalayas', 'volcano', 'lava'],
    wildlife: ['species', 'mammal', 'reptile', 'bird', 'insect', 'endangered', 'predator', 'habitat', 'animal', 'shark', 'whale', 'wolf', 'bear'],
    oceans: ['ocean', 'pacific', 'atlantic', 'indian ocean', 'arctic', 'coral reef', 'trench', 'marine', 'sea', 'glacier', 'iceberg'],
    botany: ['forest', 'rainforest', 'jungle', 'amazon', 'woodland', 'canopy', 'tree', 'plant', 'flower', 'photosynthesis', 'flora'],
    weather: ['climate', 'weather', 'desert', 'sahara', 'gobi', 'hurricane', 'tornado', 'monsoon', 'atmosphere', 'ecosystem'],
  },

  entertainment: {
    film: ['film', 'movie', 'director', 'oscar', 'academy award', 'actor', 'actress', 'cinema', 'box office', 'hollywood'],
    music: ['album', 'song', 'band', 'singer', 'grammy', 'guitar', 'billboard', 'rock', 'pop', 'rapper', 'musician'],
    television: ['television', 'tv series', 'sitcom', 'episode', 'season', 'netflix', 'hbo', 'emmy', 'show'],
    video_games: ['video game', 'nintendo', 'playstation', 'xbox', 'mario', 'zelda', 'rpg', 'console', 'steam', 'pokemon'],
    animation: ['anime', 'manga', 'cartoon', 'pixar', 'disney', 'animated', 'studio ghibli', 'comic', 'marvel', 'dc comics', 'superhero', 'batman', 'spider-man'],
  },

  science_technology: {
    computers: ['computer', 'programming', 'software', 'algorithm', 'linux', 'cpu', 'internet', 'code', 'binary', 'ai', 'artificial intelligence', 'database'],
    space: ['planet', 'star', 'galaxy', 'nasa', 'moon', 'orbit', 'solar system', 'constellation', 'telescope', 'astronaut', 'mars', 'jupiter'],
    physics_chem: ['element', 'periodic table', 'atom', 'molecule', 'acid', 'chemical', 'isotope', 'compound', 'newton', 'velocity', 'gravity', 'quantum', 'relativity', 'electron'],
    biology: ['cell', 'dna', 'organism', 'evolution', 'bacteria', 'anatomy', 'gene', 'chromosome', 'protein', 'virus', 'human body'],
    inventions: ['engine', 'car', 'aircraft', 'rocket', 'bridge', 'invented', 'device', 'gadget', 'manufacturer', 'patent', 'engineer'],
  },

  arts_culture: {
    painting: ['painting', 'painter', 'canvas', 'sculpture', 'picasso', 'van gogh', 'monet', 'museum', 'mural', 'artist', 'portrait'],
    literature: ['novel', 'author', 'book', 'poem', 'poet', 'shakespeare', 'chapter', 'fiction', 'trilogy', 'play', 'playwright'],
    mythology: ['myth', 'mythology', 'folklore', 'god', 'goddess', 'zeus', 'odin', 'thor', 'hercules', 'legend', 'deity'],
    architecture: ['architect', 'architecture', 'building', 'cathedral', 'gothic', 'skyscraper', 'dome', 'blueprint', 'palace'],
    cuisine: ['dish', 'cuisine', 'ingredient', 'chef', 'cheese', 'wine', 'recipe', 'spice', 'food', 'meal', 'tradition', 'festival'],
  },
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectSubGenre(genreId, prompt, correctAnswer, defaultSubGenre = 'general') {
  const combinedText = `${prompt} ${correctAnswer}`;
  const genreRules = SUBGENRE_KEYWORDS_BY_GENRE[genreId];

  if (!genreRules) return defaultSubGenre || 'general';

  let bestSubGenre = null;
  let highestScore = 0;

  for (const [subGenreId, keywords] of Object.entries(genreRules)) {
    let score = 0;
    for (const kw of keywords) {
      const trimmed = kw.trim();
      const regex = new RegExp(`\\b${escapeRegex(trimmed)}\\b`, 'i');
      if (regex.test(combinedText)) {
        score += 1;
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestSubGenre = subGenreId;
    }
  }

  return highestScore > 0 ? bestSubGenre : defaultSubGenre;
}