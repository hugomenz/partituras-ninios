import { Component, inject, signal, computed } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SongService } from '../../services/song.service';
import { ScoreDisplay } from '../score-display/score-display';
import { Song, NoteEntry, NoteName, SpecialEntry, Octave, NOTE_NAMES, DURATIONS, NOTE_COLORS, NOTE_DARK_TEXT, isPlayableNote } from '../../models/song.model';

@Component({
  selector: 'app-song-editor',
  imports: [FormsModule, ScoreDisplay],
  templateUrl: './song-editor.html',
  styleUrl: './song-editor.scss',
})
export class SongEditor {
  private songService = inject(SongService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly noteNames = NOTE_NAMES;
  readonly durations = DURATIONS;

  title = signal('');
  beatsPerRow = signal(8);
  tempo = signal(120);
  notes = signal<NoteEntry[]>([]);

  // Nota que se está añadiendo/editando
  currentNote = signal<NoteName>('C');
  currentOctave = signal<Octave>(4);
  currentDuration = signal<number>(1);

  editingId = signal<string | null>(null);
  editingNoteIndex = signal<number | null>(null);
  quickInputText = signal('');

  previewSong = computed<Song>(() => ({
    id: 'preview',
    title: this.title() || 'Sin título',
    beatsPerRow: this.beatsPerRow(),
    tempo: this.tempo(),
    notes: this.notes(),
  }));

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const song = this.songService.getSong(id);
      if (song) {
        this.editingId.set(id);
        this.title.set(song.title);
        this.beatsPerRow.set(song.beatsPerRow);
        this.tempo.set(song.tempo || 120);
        this.notes.set([...song.notes]);
      }
    }
  }

  addNote(): void {
    const newNote: NoteEntry = {
      note: this.currentNote(),
      octave: this.currentOctave(),
      duration: this.currentDuration(),
    };

    if (this.editingNoteIndex() !== null) {
      const idx = this.editingNoteIndex()!;
      this.notes.update(notes => notes.map((n, i) => i === idx ? newNote : n));
      this.editingNoteIndex.set(null);
    } else {
      this.notes.update(notes => [...notes, newNote]);
    }
  }

  editNote(index: number): void {
    const note = this.notes()[index];
    if (note.note === 'REST' || note.note === 'BREAK') return; // Can't edit specials
    this.currentNote.set(note.note);
    this.currentOctave.set(note.octave);
    this.currentDuration.set(note.duration);
    this.editingNoteIndex.set(index);
  }

  removeNote(index: number): void {
    this.notes.update(notes => notes.filter((_, i) => i !== index));
    if (this.editingNoteIndex() === index) {
      this.editingNoteIndex.set(null);
    }
  }

  moveNote(index: number, direction: -1 | 1): void {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= this.notes().length) return;
    this.notes.update(notes => {
      const updated = [...notes];
      [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
      return updated;
    });
  }

  getNoteColor(note: NoteName | SpecialEntry): string {
    if (note === 'REST' || note === 'BREAK') return '#999';
    return NOTE_COLORS[note];
  }

  noteUseDarkText(note: NoteName | SpecialEntry): boolean {
    if (note === 'REST' || note === 'BREAK') return false;
    return NOTE_DARK_TEXT[note];
  }

  getNoteLabel(entry: NoteEntry): string {
    if (entry.note === 'BREAK') return '⏎';
    if (entry.note === 'REST') return `𝄾 ${this.getDurationLabel(entry.duration)}`;
    return `${entry.note}${entry.octave}`;
  }

  isSpecial(entry: NoteEntry): boolean {
    return !isPlayableNote(entry);
  }

  addRest(): void {
    this.notes.update(notes => [...notes, { note: 'REST' as any, octave: 4 as Octave, duration: this.currentDuration() }]);
  }

  addBreak(): void {
    this.notes.update(notes => [...notes, { note: 'BREAK' as any, octave: 4 as Octave, duration: 0 }]);
  }

  getDurationLabel(duration: number): string {
    const found = DURATIONS.find(d => d.value === duration);
    return found ? found.label : `${duration}t`;
  }

  applyQuickInput(): void {
    const parsed = this.parseQuickInput(this.quickInputText());
    if (parsed.length > 0) {
      this.notes.set(parsed);
    }
  }

  appendQuickInput(): void {
    const parsed = this.parseQuickInput(this.quickInputText());
    if (parsed.length > 0) {
      this.notes.update(notes => [...notes, ...parsed]);
    }
  }

  parseQuickInput(text: string): NoteEntry[] {
    const notes: NoteEntry[] = [];
    // Split on whitespace/comma. Keep | as a token for line-breaks.
    const tokens = text.trim().split(/[\s,]+/).filter(t => t);

    for (const token of tokens) {
      // Line-break token
      if (token === '|') {
        notes.push({ note: 'BREAK' as any, octave: 4 as Octave, duration: 0 });
        continue;
      }

      // Rest token: "_" or "_:2" (underscore with optional duration)
      const restMatch = token.match(/^_(?::(\d+\.?\d*))?$/);
      if (restMatch) {
        const dur = restMatch[1] ? parseFloat(restMatch[1]) : 1;
        notes.push({ note: 'REST' as any, octave: 4 as Octave, duration: dur });
        continue;
      }

      // Normal note
      const match = token.match(
        /^(C#|Db|Eb|D#|F#|Gb|Ab|G#|Bb|A#|C|D|E|F|G|A|B)(\d)?(?::(\d+\.?\d*))?$/i
      );
      if (!match) continue;

      const raw = match[1];
      const normalized = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
      const canonical: Record<string, NoteName> = {
        'Db': 'C#', 'D#': 'Eb', 'Gb': 'F#', 'G#': 'Ab', 'A#': 'Bb',
      };
      const noteName: NoteName = (canonical[normalized] ?? normalized) as NoteName;
      const octave = (match[2] ? parseInt(match[2]) : 4) as Octave;
      const duration = match[3] ? parseFloat(match[3]) : 1;

      if ([3, 4, 5].includes(octave) && NOTE_NAMES.includes(noteName)) {
        notes.push({ note: noteName, octave, duration });
      }
    }
    return notes;
  }

  save(): void {
    const songData = {
      title: this.title() || 'Sin título',
      beatsPerRow: this.beatsPerRow(),
      tempo: this.tempo(),
      notes: this.notes(),
    };

    if (this.editingId()) {
      this.songService.updateSong({ ...songData, id: this.editingId()! });
    } else {
      this.songService.addSong(songData);
    }
    this.router.navigate(['/']);
  }

  cancel(): void {
    this.router.navigate(['/']);
  }
}
