import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';

@Component({
  selector: 'app-staff-registry-realm',
  imports: [CommonModule],
  templateUrl: './staff-registry-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StaffRegistryRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
}
