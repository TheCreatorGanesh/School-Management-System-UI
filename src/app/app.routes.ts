import { Routes } from '@angular/router';
import { DashboardView } from './components/dashboard-view/dashboard-view';

export const routes: Routes = [
  {
    path: '',
    component: DashboardView,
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
