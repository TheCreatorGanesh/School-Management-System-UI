import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from './dashboard-view';

@Component({
  selector: 'app-finance-audit-realm',
  imports: [CommonModule],
  templateUrl: './finance-audit-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FinanceAuditRealm {
  dashboard = input.required<DashboardView>();
}
