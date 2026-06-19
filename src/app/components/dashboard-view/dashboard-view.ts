import { Component, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { AdminState, Student, StreamEvent } from '../../services/admin-state';
import { APP_CONFIG } from '../../constants/app-constants';

@Component({
  selector: 'app-dashboard-view',
  imports: [
    CommonModule,
    RouterOutlet
  ],
  templateUrl: './dashboard-view.html',
  styleUrls: ['./dashboard-view.css']
})
export class DashboardView {
  state = inject(AdminState);
  config = APP_CONFIG;
  router = inject(Router);

  // Active Workspace: 'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY' | 'START_ADMISSION'
  activeWorkspace = signal<'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY' | 'START_ADMISSION'>('ADMISSIONS');

  // Spotlight search filter state
  searchQuery = signal<string>('');

  // Manual Candidate registration signals
  candidateName = signal<string>('');
  candidateAge = signal<number>(5);
  candidateDob = signal<string>('2021-04-12');
  candidateGrade = signal<string>('Kindergarten');

  // Multi-Step Admission form wizard signals (representing the API endpoints)
  wizardStep = signal<number>(1);
  wizardKidFullName = signal<string>('');
  wizardDateOfBirth = signal<string>('2021-04-12');
  wizardGrade = signal<string>('Kindergarten');
  wizardAcademicYear = signal<string>('2026-2027');

  wizardGuardianName = signal<string>('');
  wizardGuardianRelationship = signal<string>('Mother');
  wizardGuardianPhone = signal<string>('');
  wizardGuardianEmail = signal<string>('');
  wizardGuardianIsPrimary = signal<boolean>(true);

  wizardAdmissionId = signal<string | null>(null);
  addedGuardians = signal<{
    id: string;
    fullName: string;
    relationship: string;
    phoneNumber: string;
    email: string;
    isPrimary: boolean;
  }[]>([]);

  // Validation touched states
  wizardStep1Touched = signal<boolean>(false);
  guardianFieldsTouched = signal<boolean>(false);
  overrideReasonTouched = signal<boolean>(false);
  quickCandidateTouched = signal<boolean>(false);

  // Validation indicators (computed)
  isKidFullNameInvalid = computed(() => {
    const v = this.wizardKidFullName().trim();
    return this.wizardStep1Touched() && (v.length < 2 || v.length > 100);
  });

  isDateOfBirthInvalid = computed(() => {
    const v = this.wizardDateOfBirth().trim();
    return this.wizardStep1Touched() && !v;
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
    const v = this.wizardGuardianPhone().trim();
    return this.guardianFieldsTouched() && !v;
  });

  isGuardianEmailInvalid = computed(() => {
    const v = this.wizardGuardianEmail().trim();
    return this.guardianFieldsTouched() && (!v || !v.includes('@') || !v.includes('.'));
  });

  isQuickCandidateNameInvalid = computed(() => {
    const v = this.candidateName().trim();
    return this.quickCandidateTouched() && !v;
  });

  isOverrideReasonInvalid = computed(() => {
    const v = this.overrideReason().trim();
    return this.overrideReasonTouched() && v.length < 5;
  });

  // Developer API Logs Console trace entries
  apiLogs = signal<{ timestamp: string; method: string; url: string; payload: string; response: string }[]>([]);

  // Manual student details quick editor
  tempGpa = signal<number>(85);
  tempGrade = signal<string>('Kindergarten');

  // Manual exception override justifications text
  overrideReason = signal<string>('');

  // Sidebar activity dropdown state
  showLiveFeed = signal<boolean>(false);

  // Kanban Columns List
  kanbanColumns: { id: Student['status']; title: string; subtitle: string; icon: string }[] = [
    { id: 'APPLICATION_STARTED', title: 'Application Started', subtitle: 'Initial Dossier Open', icon: 'list_alt' },
    { id: 'DOCUMENTS_UPLOADED', title: 'Documents Uploaded', subtitle: 'Scanned Profile Audited', icon: 'file_copy' },
    { id: 'REVIEWING_INVARIANTS', title: 'Reviewing Invariants', subtitle: 'Checking Constraints', icon: 'rule' },
    { id: 'APPROVED', title: 'Approved', subtitle: 'Dossier Fully Admitted', icon: 'task_alt' }
  ];

  // Drag Drop Visual helper state
  draggedOverColumn = signal<Student['status'] | null>(null);

  // Spotlight filtered results
  filteredStudents = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return [];
    return this.state.students().filter(s => 
      s.id.toLowerCase().includes(q) || 
      s.name.toLowerCase().includes(q) || 
      s.targetGrade.toLowerCase().includes(q)
    );
  });

  filteredParents = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return [];
    return this.state.parents().filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.email.toLowerCase().includes(q) ||
      p.contact.includes(q)
    );
  });

  filteredStaff = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return [];
    return this.state.staff().filter(st => 
      st.name.toLowerCase().includes(q) || 
      st.role.toLowerCase().includes(q) ||
      st.email.toLowerCase().includes(q)
    );
  });

  filteredInvoices = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return [];
    return this.state.invoices().filter(inv => 
      inv.id.toLowerCase().includes(q) || 
      inv.studentName.toLowerCase().includes(q) ||
      inv.item.toLowerCase().includes(q)
    );
  });

  hasSearchResults = computed(() => {
    return this.filteredStudents().length > 0 || 
           this.filteredParents().length > 0 || 
           this.filteredStaff().length > 0 || 
           this.filteredInvoices().length > 0;
  });

  // Calculate high-density aggregations
  totalStudentsCount = computed(() => this.state.students().length);
  incompletesCount = computed(() => this.state.students().filter(s => !s.invariantsValid).length);
  approvedCount = computed(() => this.state.students().filter(s => s.status === 'APPROVED').length);
  totalInvoicedAmount = computed(() => this.state.invoices().reduce((s, x) => s + x.amount, 0));

  constructor() {
    // Start temporary form controllers sync
    this.syncTempGpaAndGrade();

    // Synchronize activeWorkspace with active route URL
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.updateActiveWorkspaceFromUrl(event.urlAfterRedirects || event.url);
      }
    });

    // Run initial sync
    this.updateActiveWorkspaceFromUrl(this.router.url);
  }

  setWorkspace(workspace: 'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY' | 'START_ADMISSION') {
    switch (workspace) {
      case 'ADMISSIONS':
        this.router.navigateByUrl('/admissions');
        break;
      case 'FINANCE_AUDIT':
        this.router.navigateByUrl('/finance-audit');
        break;
      case 'STAFF_REGISTRY':
        this.router.navigateByUrl('/staff-registry');
        break;
      case 'START_ADMISSION':
        this.router.navigateByUrl('/start-admission');
        break;
    }
  }

  private updateActiveWorkspaceFromUrl(url: string) {
    if (url.includes('/finance-audit')) {
      this.activeWorkspace.set('FINANCE_AUDIT');
    } else if (url.includes('/staff-registry')) {
      this.activeWorkspace.set('STAFF_REGISTRY');
    } else if (url.includes('/start-admission')) {
      this.activeWorkspace.set('START_ADMISSION');
    } else {
      this.activeWorkspace.set('ADMISSIONS');
    }
  }

  // Monitor selected student modifications to populate details editor
  syncTempGpaAndGrade() {
    this.tempGpa.set(this.state.selectedStudentView()?.gpaPoints || 85);
    this.tempGrade.set(this.state.selectedStudentView()?.targetGrade || 'Kindergarten');
  }

  // Global Keyboard Listener for Ctrl + K (Opens Search)
  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      this.toggleSpotlight();
    } else if (event.key === 'Escape') {
      this.state.isSpotlightOpen.set(false);
    }
  }

  // Select student and preset temp form parameters
  onSelectStudent(studentId: string) {
    this.state.selectStudent(studentId);
    const view = this.state.selectedStudentCurrentHead();
    if (view) {
      this.tempGpa.set(view.gpaPoints);
      this.tempGrade.set(view.targetGrade);
    }
  }

  // HTML5 Drag and Drop Handlers
  onDragStart(event: DragEvent, studentId: string) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', studentId);
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragOver(event: DragEvent, columnId: Student['status']) {
    event.preventDefault();
    this.draggedOverColumn.set(columnId);
  }

  onDragLeave() {
    this.draggedOverColumn.set(null);
  }

  onDrop(event: DragEvent, columnId: Student['status']) {
    event.preventDefault();
    this.draggedOverColumn.set(null);
    if (!event.dataTransfer) return;

    const studentId = event.dataTransfer.getData('text/plain');
    if (studentId) {
      this.state.moveStudentStatusOptimistic(studentId, columnId);
    }
  }

  // Quick candidate registration dispatcher
  onCreateQuickCandidate() {
    this.quickCandidateTouched.set(true);
    const name = this.candidateName().trim();
    if (!name) return;

    this.state.addQuickStudentCandidate(
      name,
      this.candidateAge(),
      this.candidateDob(),
      this.candidateGrade()
    );

    // Reset inputs
    this.candidateName.set('');
    this.candidateAge.set(5);
    this.candidateDob.set('2021-04-12');
    this.quickCandidateTouched.set(false);
  }

  // --- CQRS ADMISSIONS WIZARD METHODS ---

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
    this.overrideReasonTouched.set(false);
    this.quickCandidateTouched.set(false);
  }

  // Update demographic scores
  onUpdateDemographicScores() {
    const current = this.state.selectedStudentCurrentHead();
    if (!current) return;

    this.state.updateStudentNotes(current.id, this.tempGpa(), this.tempGrade());
  }

  // Exception override submissions
  onAuthorizeOverride() {
    this.overrideReasonTouched.set(true);
    const reason = this.overrideReason().trim();
    if (!reason || reason.length < 5) {
      alert('Strict Operational Policy Protocol Error: Override justifications require a minimum of 5 character descriptions to preserve audit transparency.');
      return;
    }
    this.state.submitExceptionOverride(reason);
    this.overrideReason.set('');
    this.overrideReasonTouched.set(false);
  }

  onDeclineOverride() {
    this.state.cancelExceptionOverride();
    this.overrideReason.set('');
  }

  // Search Spotlight control
  toggleSpotlight() {
    const nextVal = !this.state.isSpotlightOpen();
    this.state.isSpotlightOpen.set(nextVal);
    if (nextVal) {
      this.searchQuery.set('');
    }
  }

  selectSearchResult(type: string, id: string) {
    this.state.isSpotlightOpen.set(false);
    if (type === 'student') {
      this.onSelectStudent(id);
      this.router.navigateByUrl('/admissions');
    } else if (type === 'invoice') {
      this.router.navigateByUrl('/finance-audit');
    } else if (type === 'staff') {
      this.router.navigateByUrl('/staff-registry');
    } else if (type === 'parent') {
      this.router.navigateByUrl('/staff-registry');
    }
  }

  // Format date helper
  formatIsoDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Get student count by status
  getColumnCount(status: Student['status']): number {
    return this.state.students().filter(s => s.status === status).length;
  }

  // Direct action triggering manual test triggers
  triggerManualVerification(studentId: string) {
    const student = this.state.students().find(s => s.id === studentId);
    if (!student) return;

    // Simulate manually resolving residency invariants
    this.state.students.update(all => all.map(s => {
      if (s.id === studentId) {
        const stream = this.state.eventStreams()[studentId] || [];
        const nextVer = stream.length + 1;
        const resEvent: StreamEvent = {
          aggregateSequenceNumber: nextVer,
          event: 'StudentDocumentsUploaded',
          date: new Date().toISOString(),
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Parent uploaded notarized lease. Water bill names verified.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Immunization Ledger', status: 'OK' }
          ]}
        };

        const evalVer = nextVer + 1;
        const evalEvent: StreamEvent = {
          aggregateSequenceNumber: evalVer,
          event: 'BusinessInvariantsEvaluated',
          date: new Date().toISOString(),
          actor: 'System Engine',
          description: 'Dossier invariants successfully resolved. Academic check green.',
          payload: { invariantsValid: true }
        };

        this.state.eventStreams.update(old => ({
          ...old,
          [studentId]: [...stream, resEvent, evalEvent]
        }));

        this.state.addManualBroadcast(
          `Dossier invariants manual resolution validated for S-105: Siddharth Patel.`,
          'SUCCESS',
          'ADMISSIONS',
          'Sarah Jenkins'
        );

        return {
          ...s,
          documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Immunization Ledger', status: 'OK' }
          ],
          invariantsValid: true,
          violationDetails: undefined,
          aggregateVersion: evalVer
        };
      }
      return s;
    }));

    if (this.state.selectedStudentId() === studentId) {
      this.onSelectStudent(studentId);
    }
  }
}
