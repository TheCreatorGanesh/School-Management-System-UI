import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.component.html',
})
export class ProfileComponent {
  // Profile Signals aligned with Dr. Elena Rodriguez
  public readonly profileEditMode = signal(false);
  public readonly adminName = signal('Dr. Elena Rodriguez');
  public readonly adminEmail = signal('e.rodriguez@academic-high.edu');
  public readonly adminRole = signal('Senior Mathematics Faculty & Department Lead');
  public readonly adminPhone = signal('#1145');
  public readonly adminDept = signal('East Wing, Floor 3 Office E-308');
  public readonly employeeId = signal('EDU-2024-0082');
  public readonly username = signal('erodriguez_staff');

  // Interactive toggle configurations
  public readonly emailAlerts = signal(true);
  public readonly systemMessages = signal(true);
  public readonly weeklySummary = signal(false);

  public toggleProfileEdit(): void {
    this.profileEditMode.update(e => !e);
  }

  public saveProfile(name: string, email: string, role: string, phone: string, dept: string): void {
    this.adminName.set(name);
    this.adminEmail.set(email);
    this.adminRole.set(role);
    this.adminPhone.set(phone);
    this.adminDept.set(dept);
    this.profileEditMode.set(false);
  }

  public toggleEmailAlerts(): void {
    this.emailAlerts.update(v => !v);
  }

  public toggleSystemMessages(): void {
    this.systemMessages.update(v => !v);
  }

  public toggleWeeklySummary(): void {
    this.weeklySummary.update(v => !v);
  }
}
