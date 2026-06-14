import { Routes } from '@angular/router';
import { DashboardView } from './components/dashboard-view';

export const routes: Routes = [
  { path: '', component: DashboardView },
  { path: '**', redirectTo: '' }
];
