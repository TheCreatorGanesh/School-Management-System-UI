import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';

@Component({
  selector: 'app-start-admission-realm',
  imports: [CommonModule],
  templateUrl: './start-admission-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StartAdmissionRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
}
