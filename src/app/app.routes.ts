import { Routes } from '@angular/router';
import { DashboardView } from './components/dashboard-view/dashboard-view';
import { authGuard, noAuthGuard } from './services/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./components/login-view/login-view').then(m => m.LoginView)
  },
  {
    path: '',
    component: DashboardView,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'admissions', pathMatch: 'full' },
      {
        path: 'admissions',
        loadComponent: () => import('./components/admissions-realm/admissions-realm').then(m => m.AdmissionsRealm)
      },
      {
        path: 'finance-audit',
        loadComponent: () => import('./components/finance-audit-realm/finance-audit-realm').then(m => m.FinanceAuditRealm)
      },
      {
        path: 'staff-registry',
        loadComponent: () => import('./components/staff-registry-realm/staff-registry-realm').then(m => m.StaffRegistryRealm)
      },
      {
        path: 'start-admission',
        loadComponent: () => import('./components/start-admission-realm/start-admission-realm').then(m => m.StartAdmissionRealm)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];

