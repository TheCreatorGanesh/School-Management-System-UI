import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';
import { AdminState } from '../../services/admin-state';

@Component({
  selector: 'app-start-admission-realm',
  imports: [CommonModule],
  templateUrl: './start-admission-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StartAdmissionRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
  state = inject(AdminState);

  // CQRS Admissions Multi-Step Wizard signals
  wizardStep = signal<number>(1);
  wizardKidFullName = signal<string>('');
  wizardDateOfBirth = signal<string>('2021-04-12');
  wizardGrade = signal<string>('Kindergarten');
  wizardAcademicYear = signal<string>('2026-2027');

  wizardGuardianName = signal<string>('');
  wizardGuardianRelationship = signal<string>('Father');
  wizardGuardianPhone = signal<string>('');
  wizardGuardianEmail = signal<string>('');
  wizardGuardianIsPrimary = signal<boolean>(true);

  wizardAdmissionId = signal<string | null>(null);
  addedGuardians = signal<{ id: string; fullName: string; relationship: string; phoneNumber: string; email: string; isPrimary: boolean }[]>([]);

  // Validation Touched flags
  wizardStep1Touched = signal<boolean>(false);
  guardianFieldsTouched = signal<boolean>(false);

  // Local development API Gateway telemetry logs
  apiLogs = signal<{ timestamp: string; method: string; url: string; payload: string; response: string }[]>([]);

  // Validation fields (computed)
  isKidFullNameInvalid = computed(() => {
    const v = this.wizardKidFullName().trim();
    return this.wizardStep1Touched() && (v.length < 2 || v.length > 100);
  });

  isDateOfBirthInvalid = computed(() => {
    return this.wizardStep1Touched() && !this.wizardDateOfBirth();
  });

  isAcademicYearInvalid = computed(() => {
    const v = this.wizardAcademicYear().trim();
    return this.wizardStep1Touched() && !v.match(/^\d{4}-\d{4}$/);
  });

  isGuardianNameInvalid = computed(() => {
    const v = this.wizardGuardianName().trim();
    return this.guardianFieldsTouched() && (v.length < 2 || v.length > 100);
  });

  isGuardianPhoneInvalid = computed(() => {
    return this.guardianFieldsTouched() && !this.wizardGuardianPhone().trim();
  });

  isGuardianEmailInvalid = computed(() => {
    const v = this.wizardGuardianEmail().trim();
    return this.guardianFieldsTouched() && (!v || !v.includes('@') || !v.includes('.'));
  });

  private addApiLog(method: string, url: string, payload: unknown, response: unknown) {
    const log = {
      timestamp: new Date().toISOString(),
      method,
      url,
      payload: JSON.stringify(payload, null, 2),
      response: JSON.stringify(response, null, 2)
    };
    this.apiLogs.update(logs => [log, ...logs]);
  }

  async onStartAdmissionWizard() {
    this.wizardStep1Touched.set(true);
    const fullName = this.wizardKidFullName().trim();
    if (!fullName || fullName.length < 2) {
      alert('Validation Error: Kid Full Name must be between 2 and 100 characters.');
      return;
    }
    if (!this.wizardDateOfBirth()) {
      alert('Validation Error: Date of Birth is required.');
      return;
    }
    if (!this.wizardAcademicYear().match(/^\d{4}-\d{4}$/)) {
      alert('Validation Error: Academic Year must look like "2026-2027".');
      return;
    }

    const request = {
      kidFullName: fullName,
      dateOfBirth: this.wizardDateOfBirth(),
      grade: this.wizardGrade(),
      academicYear: this.wizardAcademicYear()
    };

    try {
      const res = await fetch('/api/admissions/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} returned from start admission.`);
      }
      const response = await res.json();
      this.addApiLog('POST', '/api/admissions/start', request, response);
      
      this.state.replicateAdmissionStart(response.admissionId, request);
      this.wizardAdmissionId.set(response.admissionId);
      this.wizardStep.set(2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      alert('API Gateway Error: ' + msg);
    }
  }

  async onAddGuardianWizard() {
    this.guardianFieldsTouched.set(true);
    const id = this.wizardAdmissionId();
    if (!id) {
      alert('Transaction Error: Missing valid active admission ID context.');
      return;
    }

    const name = this.wizardGuardianName().trim();
    if (!name || name.length < 2) {
      alert('Validation Error: Guardian Full Name must be between 2 and 100 characters.');
      return;
    }
    const phone = this.wizardGuardianPhone().trim();
    if (!phone) {
      alert('Validation Error: Phone Number is required.');
      return;
    }
    const email = this.wizardGuardianEmail().trim();
    if (!email || !email.includes('@') || !email.includes('.')) {
      alert('Validation Error: A valid email address is required.');
      return;
    }

    const request = {
      fullName: name,
      relationship: this.wizardGuardianRelationship(),
      phoneNumber: phone,
      email: email,
      isPrimary: this.wizardGuardianIsPrimary()
    };

    try {
      const res = await fetch(`/api/admissions/${id}/guardian`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} returned from adding guarantor.`);
      }
      const response = await res.json();
      this.addApiLog('POST', `/api/admissions/${id}/guardian`, request, response);
      
      this.state.replicateAddGuardian(id, request);
      this.addedGuardians.update(cur => [...cur, { ...request, id: 'G-' + (cur.length + 1) }]);
      
      this.wizardGuardianName.set('');
      this.wizardGuardianPhone.set('');
      this.wizardGuardianEmail.set('');
      this.guardianFieldsTouched.set(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      alert('API Gateway Error: ' + msg);
    }
  }

  onProceedToSubmit() {
    if (this.addedGuardians().length === 0) {
      alert('Validation Error: You must register at least one parent or guardian contact before submitting for board review.');
      return;
    }
    this.wizardStep.set(3);
  }

  async onSubmitAdmissionWizard() {
    const id = this.wizardAdmissionId();
    if (!id) {
      alert('Transaction Error: Missing valid active admission ID context.');
      return;
    }

    try {
      const res = await fetch(`/api/admissions/${id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} returned from submit.`);
      }
      const response = await res.json();
      this.addApiLog('POST', `/api/admissions/${id}/submit`, {}, response);
      
      this.state.replicateSubmitAdmission(id);
      this.wizardStep.set(4);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      alert('API Gateway Error: ' + msg);
    }
  }

  onResetWizard() {
    this.wizardStep.set(1);
    this.wizardKidFullName.set('');
    this.wizardDateOfBirth.set('2021-04-12');
    this.wizardGrade.set('Kindergarten');
    this.wizardAcademicYear.set('2026-2027');
    this.wizardGuardianName.set('');
    this.wizardGuardianPhone.set('');
    this.wizardGuardianEmail.set('');
    this.wizardGuardianIsPrimary.set(true);
    this.wizardAdmissionId.set(null);
    this.addedGuardians.set([]);
    this.wizardStep1Touched.set(false);
    this.guardianFieldsTouched.set(false);
  }
}
