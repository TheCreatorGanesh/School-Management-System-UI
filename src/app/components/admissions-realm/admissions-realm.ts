import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardView } from '../dashboard-view/dashboard-view';
import { AdminState, Student, StreamEvent } from '../../services/admin-state';

@Component({
  selector: 'app-admissions-realm',
  imports: [CommonModule],
  templateUrl: './admissions-realm.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdmissionsRealm {
  dashboard = () => this._dashboard;
  private _dashboard = inject(DashboardView);
  state = inject(AdminState);

  // Manual Candidate registration signals
  candidateName = signal<string>('');
  candidateAge = signal<number>(5);
  candidateDob = signal<string>('2021-04-12');
  candidateGrade = signal<string>('Kindergarten');

  // Touched state
  quickCandidateTouched = signal<boolean>(false);

  // Validation indicators (computed)
  isQuickCandidateNameInvalid = computed(() => {
    const v = this.candidateName().trim();
    return this.quickCandidateTouched() && !v;
  });

  // Kanban Columns List
  kanbanColumns: { id: Student['status']; title: string; subtitle: string; icon: string }[] = [
    { id: 'APPLICATION_STARTED', title: 'Application Started', subtitle: 'Initial Dossier Open', icon: 'list_alt' },
    { id: 'DOCUMENTS_UPLOADED', title: 'Documents Uploaded', subtitle: 'Scanned Profile Audited', icon: 'file_copy' },
    { id: 'REVIEWING_INVARIANTS', title: 'Reviewing Invariants', subtitle: 'Checking Constraints', icon: 'rule' },
    { id: 'APPROVED', title: 'Approved', subtitle: 'Dossier Fully Admitted', icon: 'task_alt' }
  ];

  // Drag Drop Visual helper state
  draggedOverColumn = signal<Student['status'] | null>(null);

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
      this._dashboard.onSelectStudent(studentId);
    }
  }
}
