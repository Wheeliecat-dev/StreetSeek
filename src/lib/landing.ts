import type { ModeId } from '../types/game';

/**
 * Pages with an address of their own, so that search engines can find them. The build
 * makes a file for each one, see vite.config.ts. The game then opens the matching screen.
 */
export interface Landing {
  /** The address, such as "flag-quiz" for streetseek.app/flag-quiz. Empty for the menu. */
  path: string;
  /** The screen, as in "#/flags". */
  route: string;
  /** Short name, for links from other pages. */
  name: string;
  title: string;
  description: string;
  heading: string;
  text: string[];
  /** What the page starts. With more than one the player picks. Absent when the screen has its own way to start. */
  modes?: ModeId[];
  /** Explains the game instead of being one. Its screen says more than the text here, which only shows until it has loaded. */
  guide?: boolean;
}

export const HOME: Landing = {
  path: '', route: '', name: 'StreetSeek',
  title: 'StreetSeek: free online geography guessing game on real streets',
  description: 'Look around a real street and guess where in the world you are. Free in your browser, no account needed. Play world maps, streaks, flag quizzes and duels.',
  heading: 'StreetSeek',
  text: [
    'Look around a real street and guess where on Earth you are. The closer your pin, the more points you get.',
    'A free geography game in your browser. Play the world, Europe or one country, keep a streak going, or duel a friend on the same streets. You can start without an account.',
  ],
};

export const LANDINGS: Landing[] = [
  {
    path: 'world-map', route: 'world', name: 'World map game', modes: ['world', 'no-move', 'nmpz'],
    title: 'World map guessing game on real streets | StreetSeek',
    description: 'You are dropped on a real street somewhere in the world. Find clues, then mark the spot on the world map. Five streets per game, free and without an account.',
    heading: 'World map game: where on Earth is this?',
    text: [
      'You stand on a real street, anywhere from Brazil to Japan. Look around, walk on to the next corner and collect clues. Then put a pin on the world map. A perfect guess earns 5,000 points, and the points drop as your pin lands further away. A game has five streets.',
      'The first question is which part of the world you are in. The side of the road people drive on, the alphabet on the signs, the plants and the position of the sun narrow it down fast. After that, shop names, road numbers and web addresses can lead you to the right town.',
      'For a harder game, choose No moving, where you can only look around from one spot, or Frozen view, where you get a single picture and nothing else. Every street comes from a different country where possible, so countries with many roads do not take over the game.',
      'Signed-in players can also compare their best games and averages on the leaderboards.',
    ],
  },
  {
    path: 'europe-map', route: 'europe', name: 'Europe map game', modes: ['europe'],
    title: 'Europe map guessing game on real streets | StreetSeek',
    description: 'Look around a real street in Europe and mark it on the map. A European geography game with five streets per round, free in your browser and without an account.',
    heading: 'Europe map game: which country is this street in?',
    text: [
      'All five streets of this game are in Europe, from Portugal to Finland and from Ireland to Greece. Look around, walk along the road and put your pin on the map. The closer you are, the more points you get.',
      'Europe is small, so knowing the continent is not enough: the wrong country can still be a good score, but the best scores need the right region. Neighbours can look very much alike.',
      'Language helps most. The letters ł and ż are Polish, ő and ű are Hungarian, and ø is Danish or Norwegian. Greek and Cyrillic signs leave only a few countries. Without any text, look at the roofs, the road markings, the number plates and the landscape.',
      'Once you know your way around, try the Europe streak, where you name the country until you miss, or duel a friend on the same European streets.',
    ],
  },
  {
    path: 'country-maps', route: 'countries', name: 'Country maps', modes: ['country'],
    title: 'Country map game: how well do you know one country? | StreetSeek',
    description: 'Pick a country and find five of its real streets on the map. Test how well you know your own country or your next holiday, free and without an account.',
    heading: 'Country maps: five streets in one country',
    text: [
      'Pick a country and you get five real streets in it. You already know where you are, so the question becomes which town, coast or mountain valley this is. Put your pin on the map and see how close you came.',
      'There are more than forty countries to choose from, among them the United Kingdom, Germany, France, Spain, Italy, the Netherlands and Poland. Only countries with enough streets for a full game are in the list.',
      'This is a different kind of knowledge than in the world game. Road numbers, area codes on shop signs, regional building styles and the names of nearby towns on direction signs matter much more than the language.',
      'It is a good way to test how well you know home, or to get a feeling for a country before you travel there. Every game picks its streets at random.',
    ],
  },
  {
    path: 'streaks', route: 'streaks', name: 'Geography streaks', modes: ['streak', 'streak-europe', 'streak-continent', 'streak-distance'],
    title: 'Geography streak challenge: how far can you get? | StreetSeek',
    description: 'How many streets in a row can you place? Name the country or continent, or land within 500 km, until you miss. Free in your browser and without an account.',
    heading: 'Geography streaks: one miss and it is over',
    text: [
      'A streak has no fixed number of streets. You look around a real street, make your guess, and go on to the next one for as long as you are right. The first miss ends the game.',
      'There are four kinds. In the country streak your pin must land in the right country, anywhere in the world. The Europe streak does the same with only European streets. In the continent streak the right continent is enough, which makes it a good start for beginners. In the distance streak borders do not matter, but your pin must land within 500 km of the street.',
      'A streak rewards certainty instead of speed. Walk on until you find a sign, a number plate or a flag before you lock in your guess, because one careless pin costs you everything.',
      'Signed-in players can compare their longest streaks on the leaderboards.',
    ],
  },
  {
    path: 'duels', route: 'duel', name: 'Geography duels',
    title: 'Geography duels: play 1v1 with a friend online | StreetSeek',
    description: 'Challenge a friend to a 1v1 geography game. You both see the same places on the same clock, and the most points win. Free, with an account for both players.',
    heading: 'Geography duels: same places, same clock',
    text: [
      'In a duel two players get the same rounds at the same time, and the most points win. Open a room, send your friend the link or the code, and start as soon as you are both there. Duels are free, but both players need an account.',
      'You choose what to play: real streets in the whole world or only in Europe, walking videos from cities, satellite pictures, flags or country outlines. You also set the time per round, from 30 seconds to five minutes, and whether you play one match or the best of three.',
      'After every round you see both guesses next to the right answer, so you find out who recognised the road signs and who was just lucky. Afterwards you can ask for a rematch.',
      'Nobody around to play with? In ranked you meet an opponent of about your own strength, win or lose rank points, and climb from Bronze to Diamond.',
    ],
  },
  {
    path: 'flag-quiz', route: 'flags', name: 'Flag quiz',
    title: 'Flag quiz: guess the country by its flag | StreetSeek',
    description: 'See a flag, type the country. Ten random flags of the world per game, free in your browser and without an account.',
    heading: 'Flag quiz: guess the country',
    text: [
      'You see a flag and type the name of the country. Every game has ten random flags from almost 200 countries, from easy ones like Japan to hard ones like Kiribati.',
      'The country names are suggested as you type, so spelling is no problem. Flags that look the same, such as Chad and Romania, count for both countries. Your best score is kept in your browser.',
      'Stuck on one? Ask for a hint. Hints tell you something about the country and do not cost points, so you also learn a little about places you have never heard of.',
      'Many flags come in families, and knowing them helps. A cross that sits left of the middle points to the Nordic countries. Red, green, yellow and black are common in Africa, and red, white, black and green in the Arab world. Stars, suns and birds are often what sets two similar flags apart.',
    ],
  },
  {
    path: 'country-outline-quiz', route: 'outlines', name: 'Country outline quiz',
    title: 'Country outline quiz: guess the country by its shape | StreetSeek',
    description: 'See the outline of a country and guess which one it is. Ten random country shapes per game, free in your browser and without an account.',
    heading: 'Country outline quiz: guess the shape',
    text: [
      'You see the outline of a country, without a map around it, and type its name. Every game has ten random countries.',
      'North is always up, but the shapes are not to scale: a small country fills the screen just like a large one. Look for coastlines, straight borders and odd corners. Your best score is kept in your browser.',
      'Italy and Chile are easy to spot. Countries without a coast are harder, because their borders follow rivers and mountains that you do not see here. Long straight lines are often borders that were once drawn on a map, as in much of northern Africa. A ragged edge is usually a coast with bays and islands. Faraway islands are left out.',
      'If you have no idea, ask for a hint. Hints are free. The names are suggested while you type, so you do not need to know how to spell them.',
    ],
  },
  {
    path: 'anthem-quiz', route: 'anthems', name: 'National anthem quiz',
    title: 'National anthem quiz: guess the country by its anthem | StreetSeek',
    description: 'Listen to a national anthem and guess the country. Ten random anthems from all over the world per game, free in your browser and without an account.',
    heading: 'National anthem quiz: guess the country',
    text: [
      'You hear the first half minute of a national anthem and type the name of the country. Every game has ten random anthems, from the ones you know from football matches and the Olympics to ones you have probably never heard.',
      'Most recordings are played without singing, so the language does not give the answer away. Listen to the style instead. Many European anthems sound like a hymn or a march, and several in South America open like an opera, with a long introduction. Elsewhere you may hear local instruments or scales.',
      'Some countries share a melody. Finland and Estonia do, and so do the United Kingdom and Liechtenstein. In those cases both answers count.',
      'You can pause and play the anthem again as often as you like. Hints are free, and the names of the countries are suggested as you type. Your best score is kept in your browser.',
    ],
  },
  {
    path: 'satellite-guesser', route: 'satellite', name: 'Satellite guesser', modes: ['satellite'],
    title: 'Satellite guesser: guess the place from above | StreetSeek',
    description: 'Look at a satellite picture, then put a pin on the map where you think it is. Five places per game, free and without an account.',
    heading: 'Satellite guesser',
    text: [
      'You see a place from above and put a pin on the world map where you think it is. The closer your pin, the more points you get. A game has five places.',
      'Drag and zoom to look for clues: the shape of the fields, the colour of the soil, rivers and coastlines, and how the towns are laid out.',
      'Farmland says a lot. Long, narrow strips are common in parts of France and Poland, large squares in the middle of North America, and green circles come from sprinklers that turn around a well in dry regions. Towns help too: a strict grid of streets points to the Americas more often than to Europe, where old centres are round and crooked.',
      'There are no signs to read and no people to see, so this mode tests how well you know landscapes. You can also play it as a duel against a friend.',
    ],
  },
  {
    path: 'guess-the-city', route: 'walks', name: 'Guess the city', modes: ['video'],
    title: 'Guess the city from a walking video | StreetSeek',
    description: 'Watch somebody walk through a city and guess where it is. Five cities per game, free in your browser and without an account.',
    heading: 'Guess the city from a video',
    text: [
      'You watch somebody walk through a city and put a pin on the map where you think they are. A game has five cities. The closer your pin, the more points you get.',
      'Listen as well as look. Languages, shop signs, number plates and the side of the road people drive on all give a city away.',
      'You cannot steer, so you see what the person with the camera sees. Wait for a bus, a street sign or a shop window to come by, and use the time in between to look at the buildings, the pavement and what people wear. The right city is enough for almost all points, because the distance is measured to the middle of the area where the video was filmed.',
      'Big cities are not always the easy ones. Shopping streets look alike all over the world, while a tram, a hill or a harbour can be unmistakable. If you like this mode, the daily game has five new city walks every day.',
    ],
  },
  {
    path: 'daily-geography-game', route: 'daily', name: 'Daily geography game',
    title: 'Daily geography game: five cities a day | StreetSeek',
    description: 'A new geography challenge every day. Watch five city walks, guess where they are, and compare your score with everybody else.',
    heading: 'Daily geography game',
    text: [
      'Every day there are five new city walks, the same for everybody. Watch each video and put your pin where you think it was filmed. You get one attempt.',
      'New cities arrive at midnight UTC. You can play without an account.',
      'The five cities of a day are in different countries, so one lucky region will not carry you. Each city is worth up to 5,000 points, which makes 25,000 the perfect score. When you are done, you can share your score with a link and see whether your friends do better.',
      'With an account your result joins the ranking of that day. You can also stop halfway and finish later the same day. Finish a game on several days in a row and your day streak grows, so it pays to come back tomorrow.',
    ],
  },
  {
    path: 'how-to-play', route: 'help', name: 'How to play', guide: true,
    title: 'How to play StreetSeek: rules, points and tips',
    description: 'How StreetSeek works: placing your pin, how points are counted, all game modes, tips for finding out where you are, and answers to common questions.',
    heading: 'How to play StreetSeek',
    text: [
      'You are somewhere in the world. Look around, find clues, and mark on the map where you think you are. You can move your mark until you lock in your guess. Most games have five places.',
      'The closer your mark, the more points, up to 5,000 per place. In a streak you go on until you miss. In the quizzes you name ten countries by their flag, outline or anthem.',
      'Drag to look around, click where you want to walk, and scroll or pinch to zoom. Signs, letters, road lines, the side of the road people drive on and the position of the sun all help.',
      'StreetSeek is free and has no ads. You do not need an account, except for duels, ranked, friends and the leaderboards.',
    ],
  },
];

/** The page for a route, such as ["flags"]. Screens below it, such as one duel, are not that page. */
export const landingFor = ([route, ...rest]: string[]): Landing | undefined =>
  (rest.length ? undefined : LANDINGS.find((l) => l.route === route));
