/**
 * A player's character. It is stored as one letter per part, in the order of
 * PARTS: "a" is the first option. Only ever add options at the end of a list,
 * or saved characters change their looks. The parts in LONG have more options
 * than letters: another letter after all the others says how many alphabets to add.
 */
export const SKINS = ['#ffdcc2', '#f6bf95', '#dd9a68', '#b87445', '#8a5230', '#5c3521'];
export const HAIR_COLOURS = ['#2a1a1f', '#6b3f2a', '#b5652f', '#f2c14e', '#e8e3f2', '#ff7f9f', '#5cc8e0', '#8b62e8'];
export const CLOTHES_COLOURS = ['#ffc145', '#ff6f6f', '#ff9ec4', '#8b62e8', '#4f8df0', '#3fb59c', '#f5f1ff', '#3b2a63'];

export const PARTS = {
  skin: ['Porcelain', 'Peach', 'Tan', 'Caramel', 'Brown', 'Deep brown'],
  hair: ['Short', 'Spiky', 'Bob', 'Long', 'Bun', 'Curls', 'Pigtails', 'None'],
  hairColour: ['Black', 'Brown', 'Ginger', 'Blond', 'Silver', 'Pink', 'Blue', 'Purple'],
  face: ['Smile', 'Grin', 'Wink', 'Dreamy', 'Surprised', 'Cheeky'],
  clothes: ['T-shirt', 'Stripes', 'Hoodie', 'Dungarees', 'Dress', 'Heart',
    // From here on earned in Pixel Cities, see lib/wardrobe.
    'Flamenco dress', 'Guard’s tunic', 'Lederhosen', 'Edelweiss shirt', 'Kalocsa vest', 'Vyshyvanka', 'Setesdal sweater', 'Cravat', 'Fustanella',
    'Chokha', 'Yukata', 'Hanbok', 'Tang jacket', 'Batik shirt', 'Barong', 'Sari', 'Thobe', 'Show jumpsuit', 'Kilt',
    'Gondolier shirt', 'Lumberjack shirt', 'Guayabera', 'Poncho', 'Baiana dress', 'Djellaba', 'Kente cloth', 'Maasai shuka', 'Habesha kemis',
    'Shweshwe dress', 'Shearer’s singlet', 'Ikat chapan',
    'Lace collar', 'Cojoc', 'Aran sweater', 'Suzani coat', 'Shinsengumi haori', 'Longyi', 'Karakou', 'Aloha shirt', 'Huipil', 'Gomesi',
    'Dirndl', 'Kashubian vest', 'Sinh', 'Pollera',
    'Fallera dress', 'Faroese sweater', 'Carabinier’s tunic', 'Áo dài', 'Kebaya', 'Gho', 'Terracotta armour',
    'Prison stripes', 'Palenquera dress', 'Koto', 'Umushanana', 'Libaas', 'Zigzag sulu',
    'Student cape', 'Juliet gown', 'Styrian jacket', 'Gákti', 'Knight’s surcoat', 'Count’s cape', 'Space suit', 'Denim jacket', 'Bisht',
    'Sabai', 'Krama', 'Attus robe', 'Phulkari', 'Rhinestone suit', 'Junkanoo costume', 'Capulana', 'Sega dress', 'Pareo'],
  clothesColour: ['Yellow', 'Red', 'Pink', 'Purple', 'Blue', 'Green', 'White', 'Midnight'],
  hat: ['None', 'Cap', 'Beanie', 'Explorer', 'Flower', 'Headphones', 'Crown',
    // From here on earned in Pixel Cities, see lib/wardrobe.
    'Campino cap', 'Bearskin', 'Beret', 'Volendam bonnet', 'Tyrolean hat', 'Laurel wreath', 'Kraków cap', 'Oak leaf crown', 'Ushanka', 'Midsummer crown',
    'Šajkača', 'Qeleshe', 'Nón lá', 'Sindhi cap', 'Ghutra', 'Cowboy hat', 'Gondolier hat', 'Sombrero', 'Chullo', 'Chola bowler',
    'Huaso hat', 'Fez', 'Fila cap', 'Kofia', 'Cork hat', 'Doppi', 'Dhaka topi',
    'Cordobés hat', 'Florentine straw hat', 'Lajkonik hat', 'Sou’wester', 'Jester’s cap', 'Dalmatian cap', 'Capeline', 'Elf hat', 'Carapuça', 'Kumma',
    'Alsatian bow', 'Coppola', 'Txapela', 'Kukeri mask', 'Pagri', 'Herero hat',
    'Guard’s kepi', 'Barretina', 'Polar hood', 'Goliard hat', 'Dwarf cap', 'Traffic cone', 'Nutcracker hat', 'Stovepipe hat',
    'Kalpak', 'Telpek', 'Felt hat', 'Blangkon', 'Sombrero vueltiao', 'Red tuque', 'Nemes', 'Carnival plumes',
    'Verdiales hat', 'Bersagliere hat', 'Viking helmet', 'Christkind crown', 'Kornet', 'Pearl earring scarf', 'Ak-kalpak', 'Panda hood',
    'Kathakali crown', 'Tricorne', 'Tehuana headdress', 'Pava', 'Rasta tam', 'Chonete', 'Tiare crown', 'Jebala hat'],
  glasses: ['None', 'Round', 'Square', 'Sunglasses'],
} as const;

export type Part = keyof typeof PARTS;
/** The chosen option per part, as a place in its list. */
export type Character = Record<Part, number>;

const ORDER = Object.keys(PARTS) as Part[];

const LONG: Part[] = ['clothes', 'hat'];
const LETTERS = 26;

const build = (pick: (part: Part, place: number) => number) =>
  Object.fromEntries(ORDER.map((part, i) => [part, pick(part, i)])) as Character;

/** Reads a stored character. Anything unknown becomes the first option. */
export const readCharacter = (code: string | null | undefined): Character => {
  const letter = (i: number) => (code?.charCodeAt(i) ?? NaN) - 97;
  return build((part, i) => {
    const extra = LONG.includes(part) ? letter(ORDER.length + LONG.indexOf(part)) || 0 : 0;
    const option = letter(i) + extra * LETTERS;
    return option >= 0 && option < PARTS[part].length ? option : 0;
  });
};

export const writeCharacter = (character: Character): string => [
  ...ORDER.map((part) => character[part] % LETTERS),
  ...LONG.map((part) => Math.floor(character[part] / LETTERS)),
].map((n) => String.fromCharCode(97 + n)).join('');

/** A random character out of the options that the player may wear. */
export const randomCharacter = (allowed: (part: Part, option: number) => boolean): Character => build((part) => {
  const options = PARTS[part].map((_, i) => i).filter((i) => allowed(part, i));
  return options[Math.floor(Math.random() * options.length)];
});
