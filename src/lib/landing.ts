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
  /** One of the mini-games, which the page with all quizzes lists. */
  quiz?: boolean;
  /** The page that lists the mini-games. */
  hub?: boolean;
  /** Still a test: works at its address, but no page, sitemap or search engine leads to it. */
  unlisted?: boolean;
  /** Common questions with their answers. */
  faq?: [question: string, answer: string][];
}

export const HOME: Landing = {
  path: '', route: '', name: 'StreetSeek',
  title: 'StreetSeek: free online geography guessing game on real streets',
  description: 'Look around a real street and guess where in the world you are. Free in your browser, no account needed. Play world maps, streaks, flag quizzes and duels.',
  heading: 'StreetSeek',
  text: [
    'Look around a real street and guess where on Earth you are. The closer your pin, the more points you get.',
    'A free geography game in your browser. Play the world, Europe or one country, keep a streak going, or duel a friend on the same streets. You can start without an account.',
    'In Pixel Cities you walk through small cities made of pixels and look for clues.',
    'There are also eleven geography quizzes about flags, capitals, borders, country shapes, anthems and more.',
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
      'Europe is small, so knowing the continent is not enough: the points drop faster than in the world game, and the best scores need the right region. Neighbours can look very much alike.',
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
    title: 'Geography duels: play online with up to 5 people | StreetSeek',
    description: 'Challenge up to four friends to a geography game. You all see the same places on the same clock, and the most points win. Free, with an account for every player.',
    heading: 'Geography duels: same places, same clock',
    text: [
      'In a duel two to five players get the same rounds at the same time, and the most points win. Open a room, send your friends the link or the code, and start as soon as everybody is there. Duels are free, but every player needs an account.',
      'You choose what to play: real streets in the whole world or only in Europe, walking videos from cities, satellite pictures, Pixel Cities or one of seven quizzes, about flags, outlines, capitals, borders and hidden countries. You also set the time per round, from 30 seconds to five minutes, and whether you play one match or the best of three.',
      'After every round you see both guesses next to the right answer, so you find out who recognised the road signs and who was just lucky. Afterwards you can ask for a rematch.',
      'Nobody around to play with? In ranked you meet an opponent of about your own strength, win or lose rank points, and climb from Bronze to Diamond.',
    ],
  },
  {
    path: 'flag-quiz', route: 'flags', name: 'Flag quiz', quiz: true,
    title: 'Flag quiz: guess the country by its flag | StreetSeek',
    description: 'See a flag, type the country. Ten random flags of the world per game, free in your browser and without an account.',
    heading: 'Flag quiz: guess the country',
    text: [
      'You see a flag and type the name of the country. Every game has ten random flags from almost 200 countries, from easy ones like Japan to hard ones like Kiribati.',
      'Spelling is no problem: small typos and other common names, such as Holland, are understood. Flags that look the same, such as Chad and Romania, count for both countries. Your best score is kept in your browser.',
      'Stuck on one? Ask for a hint. Hints tell you something about the country and do not cost points, so you also learn a little about places you have never heard of.',
      'Many flags come in families, and knowing them helps. A cross that sits left of the middle points to the Nordic countries. Red, green, yellow and black are common in Africa, and red, white, black and green in the Arab world. Stars, suns and birds are often what sets two similar flags apart.',
    ],
    faq: [
      ['How many flags are in the quiz?', 'Almost 200: those of all members of the United Nations, plus Kosovo, Palestine, Taiwan and Vatican City. Every game picks ten at random.'],
      ['Which flags look the same?', 'Chad and Romania use almost the same blue, yellow and red. Indonesia and Monaco both have a red band above a white one. In this quiz either country counts.'],
    ],
  },
  {
    path: 'country-outline-quiz', route: 'outlines', name: 'Country outline quiz', quiz: true,
    title: 'Country outline quiz: guess the country by its shape | StreetSeek',
    description: 'See the outline of a country and guess which one it is. Ten random country shapes per game, free in your browser and without an account.',
    heading: 'Country outline quiz: guess the shape',
    text: [
      'You see the outline of a country, without a map around it, and type its name. Every game has ten random countries.',
      'North is always up, but the shapes are not to scale: a small country fills the screen just like a large one. Look for coastlines, straight borders and odd corners. Your best score is kept in your browser.',
      'Italy and Chile are easy to spot. Countries without a coast are harder, because their borders follow rivers and mountains that you do not see here. Long straight lines are often borders that were once drawn on a map, as in much of northern Africa. A ragged edge is usually a coast with bays and islands. Faraway islands are left out.',
      'If you have no idea, ask for a hint. Hints are free. Small typos and other common names are understood, so you do not need to spell everything right.',
    ],
    faq: [
      ['Are the country shapes to scale?', 'No. Every country fills the same space, so size does not give it away. North is always up.'],
      ['Are islands part of the outline?', 'Islands close to the coast are. Faraway ones are left out, because the rest of the country would become too small to see.'],
    ],
  },
  {
    path: 'anthem-quiz', route: 'anthems', name: 'National anthem quiz', quiz: true,
    title: 'National anthem quiz: guess the country by its anthem | StreetSeek',
    description: 'Listen to a national anthem and guess the country. Ten random anthems from all over the world per game, free in your browser and without an account.',
    heading: 'National anthem quiz: guess the country',
    text: [
      'You hear the first half minute of a national anthem and type the name of the country. Every game has ten random anthems, from the ones you know from football matches and the Olympics to ones you have probably never heard.',
      'Most recordings are played without singing, so the language does not give the answer away. Listen to the style instead. Many European anthems sound like a hymn or a march, and several in South America open like an opera, with a long introduction. Elsewhere you may hear local instruments or scales.',
      'Some countries share a melody. Finland and Estonia do, and so do the United Kingdom and Liechtenstein. In those cases both answers count.',
      'You can pause and play the anthem again as often as you like. Hints are free, and small typos in the names are no problem. Your best score is kept in your browser.',
    ],
    faq: [
      ['Which countries share the same anthem?', 'Cyprus uses the anthem of Greece. Finland and Estonia share a melody, as do the United Kingdom and Liechtenstein, and Tanzania and Zambia. Part of the South African anthem has that last melody too.'],
      ['Do the anthems have singing?', 'Most recordings are played without singing, so you have to recognise the music.'],
    ],
  },
  {
    path: 'border-route-game', route: 'route', name: 'Border route', quiz: true,
    title: 'Border route: connect two countries by land | StreetSeek',
    description: 'Travel from one country to another by naming the countries between them. Find the shortest route over land in this free geography game. No account needed.',
    heading: 'Border route: connect the countries',
    text: [
      'You get two countries and name the ones that lie between them, until you can travel from the first to the second without crossing the sea. From Portugal to Poland, for example, you can go through Spain, France and Germany.',
      'A game has three routes. The first needs two countries in between, the second three and the third five. Every route is worth ten points, and each country more than needed costs one.',
      'You can name the countries in any order. The map shows all borders but no names, and colours every country you add: green when it lies on a shortest route, purple when it does not. There is often more than one shortest route, and all of them count.',
      'Large countries save steps. Russia, China, Brazil and the Democratic Republic of the Congo each have nine neighbours or more, so a route through one of them is often the quickest. In a duel you and a friend get the same two countries, and the shorter route wins.',
    ],
    faq: [
      ['Do I have to find the shortest route?', 'No. Any unbroken route over land gets you there, but every country more than needed costs a point.'],
      ['Do tunnels, bridges and ferries count?', 'No, only land borders do. The United Kingdom and France are not neighbours here, although a tunnel connects them.'],
      ['Which two countries have the most neighbours?', 'China and Russia, with fourteen each.'],
    ],
  },
  {
    path: 'hot-and-cold-country-game', route: 'warmer', name: 'Warmer, colder', quiz: true,
    title: 'Hot and cold country game: find the hidden country | StreetSeek',
    description: 'Guess the mystery country. Every guess shows how far away you are and which way to go. A free hot and cold geography game, without an account.',
    heading: 'Hot and cold: find the mystery country',
    text: [
      'One country is hidden on the world map. Name any country to start. The map colours it from cold blue to hot red, and you read how far it is from the hidden country and in which direction to go.',
      'Use that for your next guess, and keep closing in until you have found it. There is no limit to the number of guesses, but the fewer you need, the better. Your best game is kept in your browser, and you can play as often as you like.',
      'A good first guess lies in the middle of things. A country such as Turkey or Egypt tells you quickly whether to look in Europe, Asia or Africa. After two guesses, compare the distances: the hidden country has to fit both.',
      'Distances run from border to border, so a country right next to the hidden one lights up red. Small island states are the hardest to find, because there is often nothing but sea around them. You can also play this game as a duel, where you and a friend look for the same country and the faster one gets more points.',
    ],
    faq: [
      ['How is the distance measured?', 'In a straight line between the nearest borders of the two countries. The arrow points from the middle of one country to the middle of the other.'],
      ['How many guesses do I get?', 'As many as you need. You can also give up to see the answer.'],
      ['Can I play more than once a day?', 'Yes. Every game hides a new country, and you can start the next one right away.'],
    ],
  },
  {
    path: 'who-am-i-country-quiz', route: 'whoami', name: 'Who am I? Country quiz', quiz: true,
    title: 'Who am I? Guess the country from clues | StreetSeek',
    description: 'Read a surprising fact and name the country. The fewer clues you need, the more points you get. Ten countries per game, free and without an account.',
    heading: 'Who am I? Guess the country from facts',
    text: [
      'It has a navy but no coast. Which country is it? In this quiz you name ten countries from facts about their history, nature, food and inventions.',
      'You start with one clue. A right answer is then worth four points. If you do not know it, ask for the next clue, which costs one point. The third clue tells you the part of the world and the number of neighbours, and the last one gives the capital.',
      'A wrong answer also costs a point and brings up the next clue, so a wild guess is not free. When you see the answer, all clues appear next to the shape of the country, so you can see what you missed.',
      'The questions cover almost 200 countries, from the largest to the smallest. Small typos are understood, and your best score is kept in your browser. In a duel with a friend the clues appear by themselves, and the sooner you answer, the more points you get.',
    ],
    faq: [
      ['How many points can I get?', 'Forty: four for each of the ten countries, if you know them all from the first clue.'],
      ['Is this quiz suitable for a classroom?', 'Yes. It is free, runs in the browser and needs no account. Reading the clues aloud works well with a group.'],
    ],
  },
  {
    path: 'same-country-game', route: 'same', name: 'Same country?', quiz: true,
    title: 'Same country or not? Compare two streets | StreetSeek',
    description: 'Look around two real streets side by side. Are they in the same country or not? Keep going until you miss. Free in your browser, without an account.',
    heading: 'Same country or not? Compare two streets',
    text: [
      'You see two real streets next to each other and can look around in both. Then you decide: are they in the same country, or in two different ones? One mistake ends the game.',
      'You do not have to know which country it is, only whether both streets belong to it. That makes this a good way to train your eye for details before you play the world map.',
      'Compare the same things on both sides: the lines on the road, the poles and wires, the number plates, the kerbs and the language on the signs. A different side of the road for driving settles it at once.',
      'Do not trust the landscape alone. One country can have both beaches and snow, and two neighbours can share the same hills. When the streets are in different countries, they are often from the same part of the world.',
    ],
    faq: [
      ['How often are both streets in the same country?', 'Half of the time, so guessing blindly does not get you far.'],
      ['Where do the pictures come from?', 'From Panoramax, an open collection of street pictures made by volunteers and local governments. The maker is named under each picture.'],
    ],
  },
  {
    path: 'capital-cities-map-quiz', route: 'capitals', name: 'Capital cities map quiz', quiz: true,
    title: 'Capital cities map quiz: pin the capital | StreetSeek',
    description: 'See the name of a capital city and pin it on a map without names. The closer you are, the more points you get. Five capitals per game, free, no account.',
    heading: 'Capital cities map quiz: where is it?',
    text: [
      'You see the name of a capital city, such as Ouagadougou or Wellington, and put a pin on the world map where you think it is. A game has five capitals from all over the world.',
      'The map shows borders but no names, so you need to know the country and find it too. The closer your pin, the more points you get, up to 5,000 per capital and 25,000 per game.',
      'A capital is not always the largest city, and rarely in the exact middle of the country. Many of them lie on a coast or a river. Several countries built a new capital inland, among them Brazil, Nigeria, Australia and Kazakhstan.',
      'You can zoom in before you place the pin and move it until you lock in your guess. Afterwards you see the right spot and the country it belongs to. You can also duel a friend: you both look for the same capital, and the closest pin gets the most points.',
    ],
    faq: [
      ['Which capitals are in the quiz?', 'Those of 194 countries. Countries whose capital is disputed or on the move are left out.'],
      ['What if a country has more than one capital?', 'The quiz uses the official or best known one. For South Africa that is Pretoria, and for Bolivia it is Sucre.'],
      ['How are the points counted?', 'By distance. A pin right on the city earns 5,000 points, one that is 500 km off still earns about 3,900.'],
    ],
  },
  {
    path: 'neighbouring-countries-quiz', route: 'neighbours', name: 'Neighbouring countries quiz', quiz: true,
    title: 'Neighbouring countries quiz: name all borders | StreetSeek',
    description: 'One country lights up on the map. Can you name every country that borders it before time runs out? Five countries per game, free and without an account.',
    heading: 'Neighbouring countries quiz: who borders whom?',
    text: [
      'One country lights up on the map and the clock starts. Name every country that shares a land border with it before time runs out. A game has five countries.',
      'The more neighbours a country has, the more time you get: 20 seconds, plus eight for each neighbour. The map shows the borders without names, and colours every neighbour you find.',
      'Work your way around the border in one direction, so you do not skip anybody. The small ones are easy to forget: Andorra between France and Spain, Liechtenstein between Austria and Switzerland, or Lesotho, which lies completely inside South Africa.',
      'When time is up you see which ones you missed. Once you know who borders whom, try Border route, where you link two countries by naming the ones between them. Both games can be played as a duel against a friend too.',
    ],
    faq: [
      ['Which country has the most neighbours?', 'China and Russia both have fourteen. Brazil, Germany and the Democratic Republic of the Congo follow with nine in this quiz. Brazil also borders French Guiana, a part of France.'],
      ['Do overseas parts of a country count?', 'No. France borders Brazil through French Guiana, for example, but you do not need to name Brazil.'],
      ['Which countries have only one neighbour?', 'Portugal, Ireland, Monaco, Lesotho, South Korea and The Gambia, among others. This quiz only asks about countries with at least two.'],
    ],
  },
  {
    path: 'satellite-guesser', route: 'satellite', name: 'Satellite guesser', modes: ['satellite'], quiz: true,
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
    path: 'geography-quizzes', route: 'quizzes', name: 'Geography quizzes', hub: true,
    title: 'Free geography quizzes: flags, capitals, borders | StreetSeek',
    description: 'Eleven free geography quizzes and map games: flags, capitals, country shapes, borders, anthems, satellite pictures and more. No account and no ads.',
    heading: 'Free geography quizzes',
    text: [
      'All mini-games of StreetSeek in one place. Pick a quiz about flags, capital cities, country shapes, borders or national anthems, and play right away in your browser.',
      'Every quiz can be played as often as you like, with new questions each time. They work on a phone, a tablet and a computer. Your best scores are kept in your browser.',
      'New to geography games? Start with the flags or with Who am I?, where clues help you along. If you already know the map, try Border route or the capital cities, where you get no names to hold on to.',
    ],
    faq: [
      ['Are the quizzes free?', 'Yes, all of them, without ads. You do not need an account either.'],
      ['Do the quizzes count for my statistics?', 'Only the satellite game does. Of the others, just your best score is kept, in your own browser.'],
    ],
  },
  {
    path: 'how-to-play', route: 'help', name: 'How to play', guide: true,
    title: 'How to play StreetSeek: rules, points and tips',
    description: 'How StreetSeek works: placing your pin, how points are counted, the rules of every game mode and mini-game, and tips for finding out where you are.',
    heading: 'How to play StreetSeek',
    text: [
      'You are somewhere in the world. Look around, find clues, and mark on the map where you think you are. You can move your mark until you lock in your guess. Most games have five places.',
      'The closer your mark, the more points, up to 5,000 per place. In a streak you go on until you miss.',
      'There are eleven mini-games, each with its own rules. In the flag, outline and anthem quizzes you type the name of the country, and in Who am I? you do so from as few clues as possible. In the capital cities and satellite games you put a pin on the map, and in the landmark quiz you name a wireframe model and where it stands.',
      'Border route asks for the countries between two others, and the neighbours quiz for all countries around one. In Warmer, colder you close in on a hidden country, and in Same country? you compare two streets. Most mini-games can also be played as a duel with a friend.',
      'Drag to look around, click where you want to walk, and scroll or pinch to zoom. Signs, letters, road lines, the side of the road people drive on and the position of the sun all help.',
      'StreetSeek is free and has no ads. You do not need an account, except for duels, ranked, friends and the leaderboards.',
    ],
  },
  {
    path: 'landmark-quiz', route: 'landmarks', name: 'Landmark quiz', quiz: true,
    title: 'Landmark quiz: guess the wireframe | StreetSeek',
    description: 'A famous landmark appears as a turning wireframe. Name it, its city and its country. Every right answer gives points. Free, no account.',
    heading: 'Landmark quiz: what is this, and where?',
    text: [
      'A famous building, statue or mountain draws itself in glowing lines. Turn it around, then type what you know: the name, the city or the country. A game has five landmarks.',
      'Every right answer counts by itself, so you also get points when you only know the country. After a right answer you can go on with the others, or type everything at once. A landmark is worth up to 5,000 points, and the third mistake ends the round.',
      'Every landmark has three free hints. The first is a fact that only some people know, and the last nearly gives it away. There are 55 landmarks in all, from Kinderdijk to the Moai, and you can also play them as a duel with up to four friends.',
      'Spelling is no problem: small typos and other common names, such as Cervino for the Matterhorn, are understood. Your best score is kept in your browser.',
    ],
  },
  {
    path: 'pixel-cities', route: 'pixel-cities', name: 'Pixel Cities',
    title: 'Pixel Cities: walk through a small pixel city and guess where it is | StreetSeek',
    description: 'Walk through a small 3D pixel city, collect clues and pick the city on the map. More than 260 cities on every continent but Antarctica. Free in your browser.',
    heading: 'Pixel Cities',
    text: [
      'You stand in an ordinary street of a real city, built out of pixels. Walk around, tap what looks like a clue, and pick the city on the map.',
      'Look at the cars, the trams, the houses, the shops and the letters on the signs. Most clues narrow it down step by step, from the part of the world to the country and then the city. After your guess you read what every clue meant. Listen too: the bells, trams, trains and markets you hear fit the city.',
      'A game has five cities. The right city gives 5,000 points. The right country, a neighbour of it or a city close by gives a part. Every city you guess right adds a stamp to your collection, and there are 32 badges to earn.',
      'Clues also give a detective bonus of up to 1,000 per city, which stays apart from your score. Did you miss some? Tap the stamp in your collection to walk through the city again. In a duel you and up to four friends get the same pixel cities on the same clock, and what you earn there counts for your collection too.',
    ],
    faq: [
      ['Which cities are in the game?', 'More than 260, on every continent but Antarctica. You can play all of them, or only one part of the world. You find out which ones by playing.'],
      ['Is my progress saved?', 'Yes. Your stamps, scores and badges are kept in your browser, or in your account when you sign in. Pixel Cities does not count for your statistics, XP or the leaderboards.'],
      ['Can I turn the street sounds off?', 'Yes, with the bell on the left of the street. The button at the top silences the whole game.'],
      ['How do I walk?', 'Tap the ground to walk there, or use W, A, S and D. Drag to look around, and scroll or pinch to zoom.'],
    ],
  },
];

/** The pages that others may link to. */
export const LISTED = LANDINGS.filter((l) => !l.unlisted);
export const QUIZ_LANDINGS = LANDINGS.filter((l) => l.quiz);

/** The page for a route, such as ["flags"]. Screens below it, such as one duel, are not that page. */
export const landingFor = ([route, ...rest]: string[]): Landing | undefined =>
  (rest.length ? undefined : LANDINGS.find((l) => l.route === route));
