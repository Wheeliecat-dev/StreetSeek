/**
 * A player's character. It is stored as one letter per part, in the order of
 * PARTS: "a" is the first option. Only ever add options at the end of a list,
 * or saved characters change their looks.
 */
export const SKINS = ['#ffdcc2', '#f6bf95', '#dd9a68', '#b87445', '#8a5230', '#5c3521'];
export const HAIR_COLOURS = ['#2a1a1f', '#6b3f2a', '#b5652f', '#f2c14e', '#e8e3f2', '#ff7f9f', '#5cc8e0', '#8b62e8'];
export const CLOTHES_COLOURS = ['#ffc145', '#ff6f6f', '#ff9ec4', '#8b62e8', '#4f8df0', '#3fb59c', '#f5f1ff', '#3b2a63'];

export const PARTS = {
  skin: ['Porcelain', 'Peach', 'Tan', 'Caramel', 'Brown', 'Deep brown'],
  hair: ['Short', 'Spiky', 'Bob', 'Long', 'Bun', 'Curls', 'Pigtails', 'None'],
  hairColour: ['Black', 'Brown', 'Ginger', 'Blond', 'Silver', 'Pink', 'Blue', 'Purple'],
  face: ['Smile', 'Grin', 'Wink', 'Dreamy', 'Surprised', 'Cheeky'],
  clothes: ['T-shirt', 'Stripes', 'Hoodie', 'Dungarees', 'Dress', 'Heart'],
  clothesColour: ['Yellow', 'Red', 'Pink', 'Purple', 'Blue', 'Green', 'White', 'Midnight'],
  hat: ['None', 'Cap', 'Beanie', 'Explorer', 'Flower', 'Headphones', 'Crown'],
  glasses: ['None', 'Round', 'Square', 'Sunglasses'],
} as const;

export type Part = keyof typeof PARTS;
/** The chosen option per part, as a place in its list. */
export type Character = Record<Part, number>;

const ORDER = Object.keys(PARTS) as Part[];

const build = (pick: (part: Part, place: number) => number) =>
  Object.fromEntries(ORDER.map((part, i) => [part, pick(part, i)])) as Character;

/** Reads a stored character. Anything unknown becomes the first option. */
export const readCharacter = (code: string | null | undefined): Character => build((part, i) => {
  const option = (code?.charCodeAt(i) ?? NaN) - 97;
  return option >= 0 && option < PARTS[part].length ? option : 0;
});

export const writeCharacter = (character: Character): string =>
  ORDER.map((part) => String.fromCharCode(97 + character[part])).join('');

export const randomCharacter = (): Character => build((part) => Math.floor(Math.random() * PARTS[part].length));
