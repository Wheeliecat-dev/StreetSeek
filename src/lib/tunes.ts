/**
 * The music of the menus, written for this game in the style of an 8-bit console: one melody, one voice
 * for the chords, one bass and one noise channel.
 *
 * Bars are separated by "|". Whatever stands in a bar divides it evenly, so "C5 E5" is two halves and eight
 * notes are eighths. "-" holds the note before it and "." is silence.
 */
export interface Tune {
  name: string;
  /** Beats per minute, and per bar. */
  tempo: number;
  beats: number;
  /** Width of the pulse wave of the melody: narrow is thin and nasal, half is round. */
  width: number;
  /** Two parts, played as A A B A. */
  a: Part;
  b: Part;
  /** Steps through the notes of the chord, for one bar. 3 is the root an octave up. */
  arpeggio: string;
  /** The same for the bass, where 1 is the root, 5 the fifth and 8 the octave. */
  bass: string;
  /** k is a kick, s a snare and h a hi-hat. */
  drums: string;
}

interface Part { melody: string; chords: string }

export const TUNES: Tune[] = [
  {
    name: 'First tram', tempo: 126, beats: 4, width: 0.25,
    a: {
      melody: `E5 - G5 - E5 C5 D5 E5 | C5 - A4 - . A4 C5 D5 | F5 - E5 D5 C5 - A4 - | D5 - - B4 G4 A4 B4 D5 |
               E5 - G5 - E5 C5 D5 E5 | C5 - A4 - . C5 E5 A5 | A5 - F5 A5 G5 - D5 F5 | E5 - D5 - C5 - . .`,
      chords: 'C | Am | F | G | C | Am | F G | C',
    },
    b: {
      melody: `A5 - - F5 A5 - C6 - | G5 - - E5 G5 - - - | F5 E5 D5 F5 G5 - B4 D5 | E5 - - - . G5 A5 B5 |
               C6 - - A5 F5 - A5 - | G5 - - E5 C5 - E5 - | A5 - E5 C5 F#5 - A5 F#5 | G5 - - D5 B4 D5 G5 .`,
      chords: 'F | C | Dm G | C | F | C | Am D | G',
    },
    arpeggio: '0 1 2 3 2 1 2 1 0 1 2 3 2 1 2 1',
    bass: '1 . 8 . 5 . 8 5',
    drums: 'k . h . s . h . k . k h s . h h',
  },
  {
    name: 'Night bus', tempo: 100, beats: 4, width: 0.5,
    a: {
      melody: `A4 - C5 E5 - - D5 C5 | A4 - - - . C5 D5 C5 | G4 - C5 E5 - - D5 E5 | D5 - - B4 - - . . |
               A4 - C5 E5 - - G5 E5 | F5 - - E5 C5 - A4 - | D5 - F5 - E5 - G#4 B4 | A4 - - - - - . .`,
      chords: 'Am | F | C | G | Am | F | Dm E | Am',
    },
    b: {
      melody: `C5 - F5 - A5 - G5 F5 | G5 - - D5 B4 - D5 - | G5 - - E5 B4 - E5 - | C5 - - D5 E5 - - - |
               C5 - F5 - A5 - G5 F5 | G5 - - A5 B5 - G5 - | C6 - - G5 E5 - G5 - | G#5 - - E5 B4 - . .`,
      chords: 'F | G | Em | Am | F | G | C | E',
    },
    arpeggio: '0 . 1 . 2 . 3 . 2 . 1 . 2 . 1 .',
    bass: '1 - - 1 5 - 8 -',
    drums: 'k . . h . . h . s . . h . . h .',
  },
  {
    name: 'Postcards', tempo: 152, beats: 3, width: 0.25,
    a: {
      melody: `C5 F5 A5 | A5 - - G5 F5 - | D5 F5 A#5 | G5 - - |
               C5 F5 A5 | D6 - - C6 A5 - | A#5 - A5 G5 E5 - | F5 - -`,
      chords: 'F | Dm | A# | C | F | Dm | Gm - C | F',
    },
    b: {
      melody: `A#5 - - A5 A#5 - | G5 - - E5 C5 - | A5 - - G5 A5 - | F5 - - E5 D5 - |
               G5 - - F5 G5 - | E5 - - D5 C5 - | F5 A5 C6 | A#5 - - G5 E5 -`,
      chords: 'A# | C | Am | Dm | Gm | C | F | C',
    },
    arpeggio: '. . . . 0 1 2 1 0 1 2 1',
    bass: '1 - . . 5 .',
    drums: 'k . h . h .',
  },
  {
    name: 'Around the world', tempo: 140, beats: 4, width: 0.125,
    a: {
      melody: `D5 - - A4 D5 - F#5 - | E5 - - C5 G4 - C5 - | B4 - D5 - G5 - F#5 G5 | A5 - - F#5 D5 - . . |
               D5 - - A4 D5 - F#5 - | G5 - - E5 C5 - E5 - | D5 - B4 D5 C#5 - E5 - | D5 - - - - - . .`,
      chords: 'D | C | G | D | D | C | G A | D',
    },
    b: {
      melody: `F#5 - - D5 F#5 - B5 - | G5 - - B5 G5 - D5 - | F#5 - - D5 A5 - F#5 - | E5 - - - C#5 - E5 - |
               F#5 - - D5 F#5 - B5 - | D6 - - B5 G5 - B5 - | G5 - E5 - G5 - B5 - | A5 - - E5 C#5 - A4 -`,
      chords: 'Bm | G | D | A | Bm | G | Em | A',
    },
    arpeggio: '0 2 1 2 3 2 1 2 0 2 1 2 3 2 1 2',
    bass: '1 1 . 1 5 . 1 8',
    drums: 'k . h h s . h . k k h . s . h s',
  },
];
