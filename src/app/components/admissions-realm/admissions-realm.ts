import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';

@Component({
  selector: 'app-admissions-realm',
  imports: [CommonModule],
  templateUrl: './admissions-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdmissionsRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
}
