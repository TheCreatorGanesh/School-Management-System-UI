import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { LoginComponent } from './pages/login/login.component';
import { RegistrationComponent } from './pages/registration/registration.component';
import { StudentRegistryComponent } from './pages/student-registry/student-registry.component';
import { TeacherRegistryComponent } from './pages/teacher-registry/teacher-registry.component';
import { OnboardingComponent } from './pages/onboarding/onboarding.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { StudentDetailsComponent } from './pages/student-details/student-details.component';
import { MainLayoutComponent } from './layout/main-layout.component';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', component: LandingComponent },
      { path: 'student-registry', component: StudentRegistryComponent },
      { path: 'student-registry/:studentId', component: StudentDetailsComponent },
      { path: 'teacher-registry', component: TeacherRegistryComponent },
      { path: 'registration', component: RegistrationComponent },
      { path: 'onboarding', component: OnboardingComponent },
      { path: 'profile', component: ProfileComponent },
    ]
  },
  { path: '**', redirectTo: '' }
];

