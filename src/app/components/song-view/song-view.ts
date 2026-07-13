import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SongService } from '../../services/song.service';
import { ScoreDisplay } from '../score-display/score-display';
import { Song } from '../../models/song.model';

@Component({
  selector: 'app-song-view',
  imports: [ScoreDisplay],
  templateUrl: './song-view.html',
  styleUrl: './song-view.scss',
})
export class SongView {
  private songService = inject(SongService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  song = signal<Song | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const song = this.songService.getSong(id);
      if (song) {
        this.song.set(song);
      } else {
        this.router.navigate(['/']);
      }
    }
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  editSong(): void {
    const song = this.song();
    if (song) {
      this.router.navigate(['/editor', song.id]);
    }
  }

  printScore(): void {
    window.print();
  }
}
