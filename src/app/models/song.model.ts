export type NoteName = 'C' | 'C#' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'Ab' | 'A' | 'Bb' | 'B';
export type SpecialEntry = 'REST' | 'BREAK';   // silence / forced line-break
export type Octave = 3 | 4 | 5;

export interface NoteEntry {
  note: NoteName | SpecialEntry;
  octave: Octave;
  duration: number; // in beats: 0.5=corchea, 1=negra, 2=blanca
}

export function isPlayableNote(entry: NoteEntry): boolean {
  return entry.note !== 'REST' && entry.note !== 'BREAK';
}

export interface Song {
  id: string;
  title: string;
  beatsPerRow: number;
  tempo: number; // BPM
  notes: NoteEntry[];
}

// All 12 chromatic notes in order
export const NOTE_NAMES: NoteName[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

// Natural notes only (for display grouping)
export const NATURAL_NOTES: NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

// Semitone index within octave (0-11). Used for vertical pitch positioning.
export const NOTE_SEMITONES: Record<NoteName, number> = {
  'C': 0, 'C#': 1, 'D': 2, 'Eb': 3, 'E': 4,
  'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11,
};

// Absolute semitone = octave * 12 + NOTE_SEMITONES[note]
export function absoluteSemitone(note: NoteName, octave: Octave): number {
  return octave * 12 + NOTE_SEMITONES[note];
}

// Whether a note is an accidental (black key) — shown with stripe pattern
export const NOTE_IS_ACCIDENTAL: Record<NoteName, boolean> = {
  'C': false, 'C#': true, 'D': false, 'Eb': true, 'E': false,
  'F': false, 'F#': true, 'G': false, 'Ab': true, 'A': false, 'Bb': true, 'B': false,
};

// Color per note. Accidentals use the color of their own LETTER note.
// e.g. C# = C (red), Eb = E (orange), Ab = A (yellow), Bb = B (purple)
// These match Laia's piano stickers.
export const NOTE_COLORS: Record<NoteName, string> = {
  'C':  '#C62828', // Red
  'C#': '#C62828', // C → Red (striped)
  'D':  '#29B6F6', // Light Blue
  'Eb': '#FF8F00', // E → Amber/Orange (striped)
  'E':  '#FF8F00', // Amber/Orange
  'F':  '#2E7D32', // Dark Green
  'F#': '#2E7D32', // F → Dark Green (striped)
  'G':  '#1565C0', // Dark Blue
  'Ab': '#F9A825', // A → Golden Yellow (striped)
  'A':  '#F9A825', // Golden Yellow
  'Bb': '#6A1B9A', // B → Purple (striped)
  'B':  '#6A1B9A', // Purple
};

// Whether the note label needs dark text (light background color)
export const NOTE_DARK_TEXT: Record<NoteName, boolean> = {
  'C': false, 'C#': false, 'D': false, 'Eb': false, 'E': false,
  'F': false, 'F#': false, 'G': false, 'Ab': true, 'A': true, 'Bb': false, 'B': false,
};

export const NOTE_FREQUENCIES: Record<string, number> = {
  'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'Eb3': 155.56, 'E3': 164.81,
  'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'Ab3': 207.65, 'A3': 220.00,
  'Bb3': 233.08, 'B3': 246.94,
  'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'Eb4': 311.13, 'E4': 329.63,
  'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'Ab4': 415.30, 'A4': 440.00,
  'Bb4': 466.16, 'B4': 493.88,
  'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'Eb5': 622.25, 'E5': 659.25,
  'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'Ab5': 830.61, 'A5': 880.00,
  'Bb5': 932.33, 'B5': 987.77,
};

export const DURATIONS = [
  { value: 0.5, label: '♪ Corchea' },
  { value: 1,   label: '♩ Negra' },
  { value: 2,   label: '𝅗𝅥 Blanca' },
];
