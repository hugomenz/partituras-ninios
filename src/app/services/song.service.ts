import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Song } from '../models/song.model';

export interface SongGroup {
  id: string;
  name: string;
  songIds: string[];
}

@Injectable({ providedIn: 'root' })
export class SongService {
  private http = inject(HttpClient);
  private readonly API = '/api/songs';
  private readonly GROUPS_API = '/api/groups';

  readonly songs = signal<Song[]>([]);
  readonly groups = signal<SongGroup[]>([]);

  constructor() {
    this.loadSongs();
    this.loadGroups();
  }

  private loadSongs(): void {
    this.http.get<Song[]>(this.API).subscribe(songs => {
      this.songs.set(songs);
    });
  }

  private loadGroups(): void {
    this.http.get<SongGroup[]>(this.GROUPS_API).subscribe(groups => {
      this.groups.set(groups);
    });
  }

  getSong(id: string): Song | undefined {
    return this.songs().find(s => s.id === id);
  }

  addSong(song: Omit<Song, 'id'>): void {
    this.http.post<Song>(this.API, song).subscribe(saved => {
      this.songs.update(songs => [...songs, saved]);
    });
  }

  updateSong(song: Song): void {
    this.songs.update(songs => songs.map(s => s.id === song.id ? song : s));
    this.http.put<Song>(`${this.API}/${song.id}`, song).subscribe();
  }

  deleteSong(id: string): void {
    this.songs.update(songs => songs.filter(s => s.id !== id));
    this.http.delete(`${this.API}/${id}`).subscribe();
    // Also remove from any groups
    this.groups.update(groups =>
      groups.map(g => ({ ...g, songIds: g.songIds.filter(sid => sid !== id) }))
    );
    for (const g of this.groups()) {
      this.http.put<SongGroup>(`${this.GROUPS_API}/${g.id}`, g).subscribe();
    }
  }

  // ── Group management ──────────────────────────────────────

  addGroup(name: string): void {
    const group: Omit<SongGroup, 'id'> = { name, songIds: [] };
    this.http.post<SongGroup>(this.GROUPS_API, group).subscribe(saved => {
      this.groups.update(groups => [...groups, saved]);
    });
  }

  renameGroup(id: string, name: string): void {
    this.groups.update(groups => groups.map(g => g.id === id ? { ...g, name } : g));
    const group = this.groups().find(g => g.id === id);
    if (group) {
      this.http.put<SongGroup>(`${this.GROUPS_API}/${id}`, group).subscribe();
    }
  }

  deleteGroup(id: string): void {
    this.groups.update(groups => groups.filter(g => g.id !== id));
    this.http.delete(`${this.GROUPS_API}/${id}`).subscribe();
  }

  moveSongToGroup(songId: string, fromGroupId: string | null, toGroupId: string | null): void {
    // Remove from source group
    if (fromGroupId) {
      this.groups.update(groups =>
        groups.map(g => g.id === fromGroupId
          ? { ...g, songIds: g.songIds.filter(id => id !== songId) }
          : g)
      );
      const fromGroup = this.groups().find(g => g.id === fromGroupId);
      if (fromGroup) {
        this.http.put<SongGroup>(`${this.GROUPS_API}/${fromGroupId}`, fromGroup).subscribe();
      }
    }

    // Add to target group
    if (toGroupId) {
      this.groups.update(groups =>
        groups.map(g => g.id === toGroupId && !g.songIds.includes(songId)
          ? { ...g, songIds: [...g.songIds, songId] }
          : g)
      );
      const toGroup = this.groups().find(g => g.id === toGroupId);
      if (toGroup) {
        this.http.put<SongGroup>(`${this.GROUPS_API}/${toGroupId}`, toGroup).subscribe();
      }
    }
  }

  /** Returns songs that don't belong to any group */
  ungroupedSongs(): Song[] {
    const allGrouped = new Set(this.groups().flatMap(g => g.songIds));
    return this.songs().filter(s => !allGrouped.has(s.id));
  }

  /** Returns songs for a specific group */
  groupSongs(groupId: string): Song[] {
    const group = this.groups().find(g => g.id === groupId);
    if (!group) return [];
    return group.songIds
      .map(id => this.songs().find(s => s.id === id))
      .filter((s): s is Song => !!s);
  }
}
