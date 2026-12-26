import { enliven } from './life.mjs';
import { spread } from './spread.mjs';
import { still } from './still.mjs';

/** What a world.mjs exports. x is right, y is up, z is away from you at the start, all in metres. */
export type Point = [number, number, number];
export interface Texture { levels: { w: number; h: number; d: Uint8Array | Uint8ClampedArray }[] }
/** A flat piece: corners from top left, clockwise. */
export interface Quad { tex: Texture; p: Point[]; light?: number; clue?: string; sway?: number; uv?: [number, number]; flat?: number | boolean }
/** Something that always turns towards you. */
export interface Sprite { tex: Texture; x: number; y: number; z: number; w: number; h: number; light: number; clue?: string; flat?: undefined }
export interface Clue {
  id: string;
  name: string;
  /** Shows while playing and names no country. */
  see: string;
  /** Explains the clue after the guess. */
  tell: string;
  /** How close you must be, in metres. */
  reach: number;
  /** Large things, which small clues in front of them beat. */
  wide?: boolean;
}
type Box = [x0: number, x1: number, z0: number, z1: number];
export interface World {
  ANSWER: { lat: number; lng: number; country: string; name: string };
  CLUES: Clue[];
  SKY: { tex: Texture; top: number; below: string; fog?: [number, number, number]; clue: { id: string; az: [number, number]; el: [number, number] } };
  START: { x: number; z: number; yaw: number; pitch: number };
  /** Where you can walk, and what stands in the way there. */
  areas: Box[];
  solid: Box[];
  quads: Quad[];
  sprites: Sprite[];
  pigeons: { i: number; home: Point; up: number; s: Sprite }[];
  groundAt: (x: number, z: number) => number;
  /** What drives around. A model is built around the origin with its front to +z, and sin and cos turn it. */
  movers?: { model: Quad[]; x: number; y: number; z: number; sin: number; cos: number }[];
  /** Moves the people. */
  tick?: (seconds: number, me: { x: number; z: number }) => void;
}

export interface City {
  id: string;
  /** Only for whoever reads this list. */
  name: string;
  /** The compass bearing of the z direction, in degrees. The game shows no compass, so it is only a note. Where something known is on the horizon, it is really there. */
  north: number;
  load: () => Promise<World>;
}

const city = (id: string, name: string, north: number, load: () => Promise<unknown>): City =>
  ({ id, name, north, load: async () => still(enliven(spread((await load()) as World), id)) });

export const CITIES: City[] = [
  city('lisbon', 'Lisbon', 218, () => import('./lisbon/world.mjs')),
  city('kyiv', 'Kyiv', 261, () => import('./kyiv/world.mjs')),
  city('warsaw', 'Warsaw', 254, () => import('./warsaw/world.mjs')),
  city('petersburg', 'St Petersburg', 19, () => import('./petersburg/world.mjs')),
  city('london', 'London', 348, () => import('./london/world.mjs')),
  city('paris', 'Paris', 62, () => import('./paris/world.mjs')),
  city('berlin', 'Berlin', 181, () => import('./berlin/world.mjs')),
  city('rome', 'Rome', 330, () => import('./rome/world.mjs')),
  city('amsterdam', 'Amsterdam', 71, () => import('./amsterdam/world.mjs')),
  city('rotterdam', 'Rotterdam', 179, () => import('./rotterdam/world.mjs')),
  city('frankivsk', 'Ivano-Frankivsk', 354, () => import('./frankivsk/world.mjs')),
  city('belgrade', 'Belgrade', 127, () => import('./belgrade/world.mjs')),
  city('vegas', 'Las Vegas', 208, () => import('./vegas/world.mjs')),
  city('frankfurt', 'Frankfurt', 350, () => import('./frankfurt/world.mjs')),
  city('brussels', 'Brussels', 90, () => import('./brussels/world.mjs')),
  city('antwerp', 'Antwerp', 20, () => import('./antwerp/world.mjs')),
  city('zurich', 'Zurich', 345, () => import('./zurich/world.mjs')),
  city('bern', 'Bern', 265, () => import('./bern/world.mjs')),
  city('munich', 'Munich', 205, () => import('./munich/world.mjs')),
  city('vienna', 'Vienna', 270, () => import('./vienna/world.mjs')),
  city('prague', 'Prague', 0, () => import('./prague/world.mjs')),
  city('bratislava', 'Bratislava', 0, () => import('./bratislava/world.mjs')),
  city('budapest', 'Budapest', 45, () => import('./budapest/world.mjs')),
  city('bucharest', 'Bucharest', 190, () => import('./bucharest/world.mjs')),
  city('zagreb', 'Zagreb', 190, () => import('./zagreb/world.mjs')),
  city('sarajevo', 'Sarajevo', 270, () => import('./sarajevo/world.mjs')),
  city('podgorica', 'Podgorica', 0, () => import('./podgorica/world.mjs')),
  city('kotor', 'Kotor', 135, () => import('./kotor/world.mjs')),
  city('nis', 'Nis', 0, () => import('./nis/world.mjs')),
  city('sofia', 'Sofia', 195, () => import('./sofia/world.mjs')),
  city('istanbul', 'Istanbul', 180, () => import('./istanbul/world.mjs')),
  city('ankara', 'Ankara', 180, () => import('./ankara/world.mjs')),
  city('skopje', 'Skopje', 30, () => import('./skopje/world.mjs')),
  city('tirana', 'Tirana', 85, () => import('./tirana/world.mjs')),
  city('athens', 'Athens', 180, () => import('./athens/world.mjs')),
  city('nicosia', 'Nicosia', 10, () => import('./nicosia/world.mjs')),
  city('tbilisi', 'Tbilisi', 225, () => import('./tbilisi/world.mjs')),
  city('moscow', 'Moscow', 245, () => import('./moscow/world.mjs')),
  city('minsk', 'Minsk', 45, () => import('./minsk/world.mjs')),
  city('vilnius', 'Vilnius', 90, () => import('./vilnius/world.mjs')),
  city('riga', 'Riga', 320, () => import('./riga/world.mjs')),
  city('tallinn', 'Tallinn', 70, () => import('./tallinn/world.mjs')),
  city('madrid', 'Madrid', 135, () => import('./madrid/world.mjs')),
  city('barcelona', 'Barcelona', 45, () => import('./barcelona/world.mjs')),
  city('porto', 'Porto', 265, () => import('./porto/world.mjs')),
  city('copenhagen', 'Copenhagen', 220, () => import('./copenhagen/world.mjs')),
  city('stockholm', 'Stockholm', 315, () => import('./stockholm/world.mjs')),
  city('oslo', 'Oslo', 340, () => import('./oslo/world.mjs')),
  city('helsinki', 'Helsinki', 355, () => import('./helsinki/world.mjs')),
  city('thessaloniki', 'Thessaloniki', 310, () => import('./thessaloniki/world.mjs')),
  city('tokyo', 'Tokyo', 115, () => import('./tokyo/world.mjs')),
  city('osaka', 'Osaka', 0, () => import('./osaka/world.mjs')),
  city('seoul', 'Seoul', 189, () => import('./seoul/world.mjs')),
  city('busan', 'Busan', 262, () => import('./busan/world.mjs')),
  city('beijing', 'Beijing', 290, () => import('./beijing/world.mjs')),
  city('shanghai', 'Shanghai', 75, () => import('./shanghai/world.mjs')),
  city('guangzhou', 'Guangzhou', 100, () => import('./guangzhou/world.mjs')),
  city('shenzhen', 'Shenzhen', 330, () => import('./shenzhen/world.mjs')),
  city('hongkong', 'Hong Kong', 278, () => import('./hongkong/world.mjs')),
  city('taipei', 'Taipei', 80, () => import('./taipei/world.mjs')),
  city('pyongyang', 'Pyongyang', 345, () => import('./pyongyang/world.mjs')),
  city('bangkok', 'Bangkok', 0, () => import('./bangkok/world.mjs')),
  city('hanoi', 'Hanoi', 20, () => import('./hanoi/world.mjs')),
  city('saigon', 'Ho Chi Minh City', 75, () => import('./saigon/world.mjs')),
  city('phnompenh', 'Phnom Penh', 170, () => import('./phnompenh/world.mjs')),
  city('kualalumpur', 'Kuala Lumpur', 130, () => import('./kualalumpur/world.mjs')),
  city('singapore', 'Singapore', 115, () => import('./singapore/world.mjs')),
  city('jakarta', 'Jakarta', 5, () => import('./jakarta/world.mjs')),
  city('manila', 'Manila', 0, () => import('./manila/world.mjs')),
  city('cebu', 'Cebu', 330, () => import('./cebu/world.mjs')),
  city('mumbai', 'Mumbai', 190, () => import('./mumbai/world.mjs')),
  city('delhi', 'New Delhi', 90, () => import('./delhi/world.mjs')),
  city('kolkata', 'Kolkata', 180, () => import('./kolkata/world.mjs')),
  city('karachi', 'Karachi', 80, () => import('./karachi/world.mjs')),
  city('dhaka', 'Dhaka', 255, () => import('./dhaka/world.mjs')),
  city('riyadh', 'Riyadh', 350, () => import('./riyadh/world.mjs')),
  city('dublin', 'Dublin', 0, () => import('./dublin/world.mjs')),
  city('reykjavik', 'Reykjavik', 124, () => import('./reykjavik/world.mjs')),
  city('ljubljana', 'Ljubljana', 90, () => import('./ljubljana/world.mjs')),
  city('luxembourg', 'Luxembourg', 95, () => import('./luxembourg/world.mjs')),
  city('valletta', 'Valletta', 135, () => import('./valletta/world.mjs')),
  city('chisinau', 'Chișinău', 35, () => import('./chisinau/world.mjs')),
  city('pristina', 'Pristina', 135, () => import('./pristina/world.mjs')),
  city('edinburgh', 'Edinburgh', 205, () => import('./edinburgh/world.mjs')),
  city('venice', 'Venice', 95, () => import('./venice/world.mjs')),
  city('naples', 'Naples', 105, () => import('./naples/world.mjs')),
  city('newyork', 'New York City', 29, () => import('./newyork/world.mjs')),
  city('sanfrancisco', 'San Francisco', 350, () => import('./sanfrancisco/world.mjs')),
  city('neworleans', 'New Orleans', 315, () => import('./neworleans/world.mjs')),
  city('chicago', 'Chicago', 270, () => import('./chicago/world.mjs')),
  city('miami', 'Miami', 5, () => import('./miami/world.mjs')),
  city('toronto', 'Toronto', 165, () => import('./toronto/world.mjs')),
  city('montreal', 'Montreal', 270, () => import('./montreal/world.mjs')),
  city('vancouver', 'Vancouver', 90, () => import('./vancouver/world.mjs')),
  city('mexicocity', 'Mexico City', 45, () => import('./mexicocity/world.mjs')),
  city('havana', 'Havana', 85, () => import('./havana/world.mjs')),
  city('rio', 'Rio de Janeiro', 270, () => import('./rio/world.mjs')),
  city('saopaulo', 'São Paulo', 315, () => import('./saopaulo/world.mjs')),
  city('salvador', 'Salvador', 0, () => import('./salvador/world.mjs')),
  city('buenosaires', 'Buenos Aires', 0, () => import('./buenosaires/world.mjs')),
  city('santiago', 'Santiago', 90, () => import('./santiago/world.mjs')),
  city('lima', 'Lima', 315, () => import('./lima/world.mjs')),
  city('cusco', 'Cusco', 45, () => import('./cusco/world.mjs')),
  city('lapaz', 'La Paz', 90, () => import('./lapaz/world.mjs')),
  city('bogota', 'Bogotá', 90, () => import('./bogota/world.mjs')),
  city('quito', 'Quito', 180, () => import('./quito/world.mjs')),
  city('cairo', 'Cairo', 0, () => import('./cairo/world.mjs')),
  city('marrakesh', 'Marrakesh', 225, () => import('./marrakesh/world.mjs')),
  city('tunis', 'Tunis', 270, () => import('./tunis/world.mjs')),
  city('dakar', 'Dakar', 315, () => import('./dakar/world.mjs')),
  city('accra', 'Accra', 225, () => import('./accra/world.mjs')),
  city('lagos', 'Lagos', 0, () => import('./lagos/world.mjs')),
  city('nairobi', 'Nairobi', 90, () => import('./nairobi/world.mjs')),
  city('addis', 'Addis Ababa', 0, () => import('./addis/world.mjs')),
  city('zanzibar', 'Zanzibar City', 290, () => import('./zanzibar/world.mjs')),
  city('capetown', 'Cape Town', 180, () => import('./capetown/world.mjs')),
  city('johannesburg', 'Johannesburg', 135, () => import('./johannesburg/world.mjs')),
  city('dubai', 'Dubai', 135, () => import('./dubai/world.mjs')),
  city('amman', 'Amman', 45, () => import('./amman/world.mjs')),
  city('beirut', 'Beirut', 270, () => import('./beirut/world.mjs')),
  city('tashkent', 'Tashkent', 0, () => import('./tashkent/world.mjs')),
  city('kathmandu', 'Kathmandu', 270, () => import('./kathmandu/world.mjs')),
  city('sydney', 'Sydney', 0, () => import('./sydney/world.mjs')),
  city('melbourne', 'Melbourne', 160, () => import('./melbourne/world.mjs')),
  city('auckland', 'Auckland', 0, () => import('./auckland/world.mjs')),
  city('wellington', 'Wellington', 90, () => import('./wellington/world.mjs')),
  city('nuuk', 'Nuuk', 45, () => import('./nuuk/world.mjs')),
  city('hamburg', 'Hamburg', 110, () => import('./hamburg/world.mjs')),
  city('marseille', 'Marseille', 265, () => import('./marseille/world.mjs')),
  city('yerevan', 'Yerevan', 190, () => import('./yerevan/world.mjs')),
  city('baku', 'Baku', 225, () => import('./baku/world.mjs')),
  city('ulaanbaatar', 'Ulaanbaatar', 180, () => import('./ulaanbaatar/world.mjs')),
  city('colombo', 'Colombo', 0, () => import('./colombo/world.mjs')),
  city('medellin', 'Medellin', 90, () => import('./medellin/world.mjs')),
  city('montevideo', 'Montevideo', 95, () => import('./montevideo/world.mjs')),
  city('antananarivo', 'Antananarivo', 180, () => import('./antananarivo/world.mjs')),
  city('seville', 'Seville', 270, () => import('./seville/world.mjs')),
  city('florence', 'Florence', 270, () => import('./florence/world.mjs')),
  city('krakow', 'Krakow', 60, () => import('./krakow/world.mjs')),
  city('gothenburg', 'Gothenburg', 235, () => import('./gothenburg/world.mjs')),
  city('cologne', 'Cologne', 285, () => import('./cologne/world.mjs')),
  city('bruges', 'Bruges', 315, () => import('./bruges/world.mjs')),
  city('split', 'Split', 190, () => import('./split/world.mjs')),
  city('nice', 'Nice', 70, () => import('./nice/world.mjs')),
  city('rovaniemi', 'Rovaniemi', 135, () => import('./rovaniemi/world.mjs')),
  city('sibiu', 'Sibiu', 180, () => import('./sibiu/world.mjs')),
  city('galway', 'Galway', 20, () => import('./galway/world.mjs')),
  city('funchal', 'Funchal', 0, () => import('./funchal/world.mjs')),
  city('samarkand', 'Samarkand', 0, () => import('./samarkand/world.mjs')),
  city('kyoto', 'Kyoto', 90, () => import('./kyoto/world.mjs')),
  city('muscat', 'Muscat', 80, () => import('./muscat/world.mjs')),
  city('yangon', 'Yangon', 0, () => import('./yangon/world.mjs')),
  city('algiers', 'Algiers', 270, () => import('./algiers/world.mjs')),
  city('honolulu', 'Honolulu', 115, () => import('./honolulu/world.mjs')),
  city('antigua', 'Antigua', 180, () => import('./antigua/world.mjs')),
  city('kampala', 'Kampala', 315, () => import('./kampala/world.mjs')),
  city('strasbourg', 'Strasbourg', 60, () => import('./strasbourg/world.mjs')),
  city('salzburg', 'Salzburg', 130, () => import('./salzburg/world.mjs')),
  city('palermo', 'Palermo', 10, () => import('./palermo/world.mjs')),
  city('bilbao', 'Bilbao', 310, () => import('./bilbao/world.mjs')),
  city('gdansk', 'Gdansk', 270, () => import('./gdansk/world.mjs')),
  city('plovdiv', 'Plovdiv', 180, () => import('./plovdiv/world.mjs')),
  city('jaipur', 'Jaipur', 90, () => import('./jaipur/world.mjs')),
  city('luangprabang', 'Luang Prabang', 45, () => import('./luangprabang/world.mjs')),
  city('panama', 'Panama City', 60, () => import('./panama/world.mjs')),
  city('windhoek', 'Windhoek', 100, () => import('./windhoek/world.mjs')),
  city('bologna', 'Bologna', 100, () => import('./bologna/world.mjs')),
  city('milan', 'Milan', 0, () => import('./milan/world.mjs')),
  city('valencia', 'Valencia', 110, () => import('./valencia/world.mjs')),
  city('granada', 'Granada', 170, () => import('./granada/world.mjs')),
  city('utrecht', 'Utrecht', 20, () => import('./utrecht/world.mjs')),
  city('dresden', 'Dresden', 280, () => import('./dresden/world.mjs')),
  city('bremen', 'Bremen', 150, () => import('./bremen/world.mjs')),
  city('lucerne', 'Lucerne', 200, () => import('./lucerne/world.mjs')),
  city('glasgow', 'Glasgow', 270, () => import('./glasgow/world.mjs')),
  city('liverpool', 'Liverpool', 300, () => import('./liverpool/world.mjs')),
  city('bergen', 'Bergen', 320, () => import('./bergen/world.mjs')),
  city('wroclaw', 'Wroclaw', 90, () => import('./wroclaw/world.mjs')),
  city('krumlov', 'Cesky Krumlov', 10, () => import('./krumlov/world.mjs')),
  city('dubrovnik', 'Dubrovnik', 250, () => import('./dubrovnik/world.mjs')),
  city('mostar', 'Mostar', 340, () => import('./mostar/world.mjs')),
  city('santorini', 'Santorini', 300, () => import('./santorini/world.mjs')),
  city('lviv', 'Lviv', 60, () => import('./lviv/world.mjs')),
  city('torshavn', 'Torshavn', 140, () => import('./torshavn/world.mjs')),
  city('monaco', 'Monaco', 60, () => import('./monaco/world.mjs')),
  city('sanmarino', 'San Marino', 30, () => import('./sanmarino/world.mjs')),
  city('aveiro', 'Aveiro', 270, () => import('./aveiro/world.mjs')),
  city('andorra', 'Andorra la Vella', 45, () => import('./andorra/world.mjs')),
  city('vaduz', 'Vaduz', 350, () => import('./vaduz/world.mjs')),
  city('belfast', 'Belfast', 40, () => import('./belfast/world.mjs')),
  city('longyearbyen', 'Longyearbyen', 330, () => import('./longyearbyen/world.mjs')),
  city('hoian', 'Hoi An', 200, () => import('./hoian/world.mjs')),
  city('penang', 'George Town', 80, () => import('./penang/world.mjs')),
  city('yogyakarta', 'Yogyakarta', 0, () => import('./yogyakarta/world.mjs')),
  city('varanasi', 'Varanasi', 15, () => import('./varanasi/world.mjs')),
  city('lahore', 'Lahore', 300, () => import('./lahore/world.mjs')),
  city('almaty', 'Almaty', 170, () => import('./almaty/world.mjs')),
  city('isfahan', 'Isfahan', 185, () => import('./isfahan/world.mjs')),
  city('xian', "Xi'an", 270, () => import('./xian/world.mjs')),
  city('thimphu', 'Thimphu', 340, () => import('./thimphu/world.mjs')),
  city('macau', 'Macau', 45, () => import('./macau/world.mjs')),
  city('ashgabat', 'Ashgabat', 180, () => import('./ashgabat/world.mjs')),
  city('male', 'Male', 270, () => import('./male/world.mjs')),
  city('cartagena', 'Cartagena', 250, () => import('./cartagena/world.mjs')),
  city('quebec', 'Quebec City', 210, () => import('./quebec/world.mjs')),
  city('washington', 'Washington', 90, () => import('./washington/world.mjs')),
  city('seattle', 'Seattle', 230, () => import('./seattle/world.mjs')),
  city('valparaiso', 'Valparaiso', 320, () => import('./valparaiso/world.mjs')),
  city('ushuaia', 'Ushuaia', 180, () => import('./ushuaia/world.mjs')),
  city('paramaribo', 'Paramaribo', 45, () => import('./paramaribo/world.mjs')),
  city('willemstad', 'Willemstad', 70, () => import('./willemstad/world.mjs')),
  city('fes', 'Fes', 120, () => import('./fes/world.mjs')),
  city('luxor', 'Luxor', 200, () => import('./luxor/world.mjs')),
  city('kigali', 'Kigali', 70, () => import('./kigali/world.mjs')),
  city('mindelo', 'Mindelo', 310, () => import('./mindelo/world.mjs')),
  city('suva', 'Suva', 330, () => import('./suva/world.mjs')),
];
