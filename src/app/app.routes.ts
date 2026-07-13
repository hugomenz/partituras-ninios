import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./components/song-list/song-list').then(m => m.SongList) },
  { path: 'editor', loadComponent: () => import('./components/song-editor/song-editor').then(m => m.SongEditor) },
  { path: 'editor/:id', loadComponent: () => import('./components/song-editor/song-editor').then(m => m.SongEditor) },
  { path: 'view/:id', loadComponent: () => import('./components/song-view/song-view').then(m => m.SongView) },
  { path: '**', redirectTo: '' },
];
