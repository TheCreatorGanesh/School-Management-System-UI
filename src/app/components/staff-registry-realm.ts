import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from './dashboard-view';

@Component({
  selector: 'app-staff-registry-realm',
  imports: [CommonModule],
  templateUrl: './staff-registry-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StaffRegistryRealm {
  dashboard = input.required<DashboardView>();
}
