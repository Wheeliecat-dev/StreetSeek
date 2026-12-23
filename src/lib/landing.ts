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
}

export const HOME: Landing = {
  path: '', route: '', name: 'StreetSeek',
  title: 'StreetSeek: free geography guessing game on real streets',
  description: 'Look around a real street and guess where on Earth you are. A free geography game in your browser, with flag and outline quizzes, streaks and duels.',
  heading: 'StreetSeek',
  text: [
    'Look around a real street and guess where on Earth you are. The closer your pin, the more points you get.',
    'A free geography game in your browser. Play the world, Europe or one country, keep a streak going, or duel a friend on the same streets. You can start without an account.',
  ],
};

export const LANDINGS: Landing[] = [
  {
    path: 'flag-quiz', route: 'flags', name: 'Flag quiz',
    title: 'Flag quiz: guess the country by its flag | StreetSeek',
    description: 'See a flag, type the country. Ten random flags of the world per game, free in your browser and without an account.',
    heading: 'Flag quiz: guess the country',
    text: [
      'You see a flag and type the name of the country. Every game has ten random flags from almost 200 countries, from easy ones like Japan to hard ones like Kiribati.',
      'The country names are suggested as you type, so spelling is no problem. Flags that look the same, such as Chad and Romania, count for both countries. Your best score is kept in your browser.',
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
    ],
  },
  {
    path: 'satellite-guesser', route: 'satellite', name: 'Satellite guesser',
    title: 'Satellite guesser: guess the place from above | StreetSeek',
    description: 'Look at a satellite picture, then put a pin on the map where you think it is. Five places per game, free and without an account.',
    heading: 'Satellite guesser',
    text: [
      'You see a place from above and put a pin on the world map where you think it is. The closer your pin, the more points you get. A game has five places.',
      'Drag and zoom to look for clues: the shape of the fields, the colour of the soil, rivers and coastlines, and how the towns are laid out.',
    ],
  },
  {
    path: 'guess-the-city', route: 'walks', name: 'Guess the city',
    title: 'Guess the city from a walking video | StreetSeek',
    description: 'Watch somebody walk through a city and guess where it is. Five cities per game, free in your browser and without an account.',
    heading: 'Guess the city from a video',
    text: [
      'You watch somebody walk through a city and put a pin on the map where you think they are. A game has five cities. The closer your pin, the more points you get.',
      'Listen as well as look. Languages, shop signs, number plates and the side of the road people drive on all give a city away.',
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
    ],
  },
];

export const landingFor = (route: string): Landing | undefined => LANDINGS.find((l) => l.route === route);
