import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';

@Component({
  selector: 'app-finance-audit-realm',
  imports: [CommonModule],
  templateUrl: './finance-audit-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FinanceAuditRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
}
