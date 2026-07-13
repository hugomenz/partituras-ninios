import { Component, input, computed, signal } from '@angular/core';
import {
  NoteEntry, NoteName, Song,
  NOTE_COLORS, NOTE_IS_ACCIDENTAL, NOTE_DARK_TEXT, NOTE_FREQUENCIES,
  absoluteSemitone, isPlayableNote,
} from '../../models/song.model';

/** Pixels of vertical shift per semitone distance from the row reference note. */
const PX_PER_SEMITONE = 2.5;

export interface DisplayNote {
  note: NoteEntry;
  globalIndex: number;
  /** Vertical offset in px applied ONLY to the note circle. */
  circleOffset: number;
}

@Component({
  selector: 'app-score-display',
  templateUrl: './score-display.html',
  styleUrl: './score-display.scss',
})
export class ScoreDisplay {
  song = input.required<Song>();

  playing = signal(false);
  activeNoteIndex = signal<number>(-1);

  rows = computed<DisplayNote[][]>(() => {
    const song = this.song();
    const rows: DisplayNote[][] = [];
    let currentRow: DisplayNote[] = [];
    let beatsInRow = 0;
    let globalIndex = 0;

    for (const entry of song.notes) {
      // BREAK forces a new row
      if (entry.note === 'BREAK') {
        if (currentRow.length > 0) {
          rows.push(currentRow);
          currentRow = [];
          beatsInRow = 0;
        }
        globalIndex++;
        continue;
      }

      // Natural row-breaking by beat count
      if (beatsInRow + entry.duration > song.beatsPerRow && currentRow.length > 0) {
        rows.push(currentRow);
        currentRow = [];
        beatsInRow = 0;
      }
      currentRow.push({ note: entry, globalIndex, circleOffset: 0 });
      beatsInRow += entry.duration;
      globalIndex++;
    }
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }

    // Compute vertical offsets for note circles only (bars stay on same line)
    for (const row of rows) {
      // Find the first playable note to use as pitch reference
      const ref = row.find(dn => isPlayableNote(dn.note));
      if (!ref) continue;
      const refSemitone = absoluteSemitone(ref.note.note as NoteName, ref.note.octave);
      for (const dn of row) {
        if (!isPlayableNote(dn.note)) continue;
        const curr = absoluteSemitone(dn.note.note as NoteName, dn.note.octave);
        // Higher pitch → negative (up on screen)
        dn.circleOffset = (refSemitone - curr) * PX_PER_SEMITONE;
      }
    }

    return rows;
  });

  // ── Helpers for the template ──────────────────────────────

  isPlayable(entry: NoteEntry): boolean {
    return isPlayableNote(entry);
  }

  isRest(entry: NoteEntry): boolean {
    return entry.note === 'REST';
  }

  getColor(entry: NoteEntry): string {
    if (!isPlayableNote(entry)) return 'transparent';
    return NOTE_COLORS[entry.note as NoteName];
  }

  isAccidental(entry: NoteEntry): boolean {
    if (!isPlayableNote(entry)) return false;
    return NOTE_IS_ACCIDENTAL[entry.note as NoteName];
  }

  useDarkText(entry: NoteEntry): boolean {
    if (!isPlayableNote(entry)) return false;
    return NOTE_DARK_TEXT[entry.note as NoteName];
  }

  /** Returns the display label: note letter + ♭/♯ symbol */
  getNoteLabel(entry: NoteEntry): string {
    const note = entry.note as string;
    if (note.length === 1) return note;
    if (note.endsWith('b')) return note[0] + '♭';
    if (note.endsWith('#')) return note[0] + '♯';
    return note;
  }

  getWidth(entry: NoteEntry): string {
    return `${entry.duration * 80}px`;
  }

  getCircleTranslate(dn: DisplayNote): string {
    return `translateY(${dn.circleOffset}px)`;
  }

  // ── Audio playback ────────────────────────────────────────

  private audioContext: AudioContext | null = null;

  async playSong(): Promise<void> {
    if (this.playing()) return;
    this.playing.set(true);

    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    const tempo = this.song().tempo || 120;
    const beatDuration = 60 / tempo;
    const notes = this.song().notes;

    for (let i = 0; i < notes.length; i++) {
      if (!this.playing()) break;
      const entry = notes[i];
      if (entry.note === 'BREAK') continue;       // skip breaks

      this.activeNoteIndex.set(i);

      if (isPlayableNote(entry)) {
        const key = `${entry.note}${entry.octave}`;
        const freq = NOTE_FREQUENCIES[key];
        if (freq) {
          this.playTone(freq, entry.duration * beatDuration);
        }
      }
      // REST just waits without playing a tone
      await this.sleep(entry.duration * beatDuration * 1000);
    }

    this.playing.set(false);
    this.activeNoteIndex.set(-1);
  }

  stopSong(): void {
    this.playing.set(false);
    this.activeNoteIndex.set(-1);
  }

  private playTone(frequency: number, duration: number): void {
    if (!this.audioContext) return;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = 'triangle';
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration * 0.9);
    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
