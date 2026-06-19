import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from './dashboard-view';

@Component({
  selector: 'app-start-admission-realm',
  imports: [CommonModule],
  templateUrl: './start-admission-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StartAdmissionRealm {
  dashboard = input.required<DashboardView>();
}
