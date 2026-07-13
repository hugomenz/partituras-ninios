import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SongService, SongGroup } from '../../services/song.service';
import { NoteEntry, NoteName, NOTE_COLORS, isPlayableNote } from '../../models/song.model';

@Component({
  selector: 'app-song-list',
  templateUrl: './song-list.html',
  styleUrl: './song-list.scss',
})
export class SongList {
  songService = inject(SongService);
  private router = inject(Router);

  expandedGroups = signal<Set<string>>(new Set());
  newGroupName = signal('');
  dragSongId = signal<string | null>(null);
  dragFromGroup = signal<string | null>(null);

  createNew(): void {
    this.router.navigate(['/editor']);
  }

  editSong(id: string): void {
    this.router.navigate(['/editor', id]);
  }

  viewSong(id: string): void {
    this.router.navigate(['/view', id]);
  }

  deleteSong(id: string): void {
    if (confirm('¿Eliminar esta partitura?')) {
      this.songService.deleteSong(id);
    }
  }

  toggleGroup(groupId: string): void {
    this.expandedGroups.update(set => {
      const next = new Set(set);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  isExpanded(groupId: string): boolean {
    return this.expandedGroups().has(groupId);
  }

  // ── Group CRUD ────────────────────────────────────────────

  createGroup(): void {
    const name = this.newGroupName().trim();
    if (!name) return;
    this.songService.addGroup(name);
    this.newGroupName.set('');
  }

  renameGroup(group: SongGroup): void {
    const name = prompt('Nuevo nombre del grupo:', group.name);
    if (name && name.trim()) {
      this.songService.renameGroup(group.id, name.trim());
    }
  }

  deleteGroup(group: SongGroup): void {
    if (confirm(`¿Eliminar el grupo "${group.name}"? Las canciones no se borran.`)) {
      this.songService.deleteGroup(group.id);
    }
  }

  // ── Drag & Drop ───────────────────────────────────────────

  onDragStart(event: DragEvent, songId: string, fromGroupId: string | null): void {
    this.dragSongId.set(songId);
    this.dragFromGroup.set(fromGroupId);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', songId);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDrop(event: DragEvent, toGroupId: string | null): void {
    event.preventDefault();
    const songId = this.dragSongId();
    const fromGroupId = this.dragFromGroup();
    if (songId && fromGroupId !== toGroupId) {
      this.songService.moveSongToGroup(songId, fromGroupId, toGroupId);
    }
    this.dragSongId.set(null);
    this.dragFromGroup.set(null);
  }

  // ── Helpers ───────────────────────────────────────────────

  getPreviewNotes(notes: NoteEntry[]): NoteEntry[] {
    return notes.filter(n => isPlayableNote(n)).slice(0, 16);
  }

  getNoteColor(note: NoteEntry): string {
    if (!isPlayableNote(note)) return '#ccc';
    return NOTE_COLORS[note.note as NoteName];
  }
}
