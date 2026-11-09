import { Routes } from '@angular/router';
import { GroupPage } from './pages/group.page';
import { HomePage } from './pages/home.page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Evenly — split it, square it' },
  { path: 'g/:slug', component: GroupPage, title: 'Evenly' },
  { path: '**', redirectTo: '' },
];
