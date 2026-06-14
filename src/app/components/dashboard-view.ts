import { Component, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminState, Student, StreamEvent } from '../services/admin-state';
import { APP_CONFIG } from '../constants/app-constants';

@Component({
  selector: 'app-dashboard-view',
  imports: [CommonModule],
  templateUrl: './dashboard-view.html',
  styleUrls: ['./dashboard-view.css']
})
export class DashboardView {
  state = inject(AdminState);
  config = APP_CONFIG;

  // Active Workspace: 'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY'
  activeWorkspace = signal<'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY'>('ADMISSIONS');

  // Spotlight search filter state
  searchQuery = signal<string>('');

  // Manual Candidate registration signals
  candidateName = signal<string>('');
  candidateAge = signal<number>(5);
  candidateDob = signal<string>('2021-04-12');
  candidateGrade = signal<string>('Kindergarten');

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
  }

  // Update demographic scores
  onUpdateDemographicScores() {
    const current = this.state.selectedStudentCurrentHead();
    if (!current) return;

    this.state.updateStudentNotes(current.id, this.tempGpa(), this.tempGrade());
  }

  // Exception override submissions
  onAuthorizeOverride() {
    const reason = this.overrideReason().trim();
    if (!reason || reason.length < 5) {
      alert('Strict Operational Policy Protocol Error: Override justifications require a minimum of 5 character descriptions to preserve audit transparency.');
      return;
    }
    this.state.submitExceptionOverride(reason);
    this.overrideReason.set('');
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
      this.activeWorkspace.set('ADMISSIONS');
    } else if (type === 'invoice') {
      this.activeWorkspace.set('FINANCE_AUDIT');
    } else if (type === 'staff') {
      this.activeWorkspace.set('STAFF_REGISTRY');
    } else if (type === 'parent') {
      this.activeWorkspace.set('STAFF_REGISTRY');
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
