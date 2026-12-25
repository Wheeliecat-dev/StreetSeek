/**
 * The detective bonus: points for the share of the clues that were found. It
 * stands apart from the score, so that scores stay comparable with earlier games.
 */
export const MAX_BONUS = 1000;
export const bonusOf = (found: number, of: number): number => (of > 0 ? Math.round((MAX_BONUS * Math.min(found, of)) / of) : 0);
