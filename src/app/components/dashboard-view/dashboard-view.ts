import { Component, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { AdminState } from '../../services/admin-state';
import { APP_CONFIG } from '../../constants/app-constants';
import { AuthService } from '../../services/auth-service';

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
  authService = inject(AuthService);


  // Active Workspace: 'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY' | 'START_ADMISSION'
  activeWorkspace = signal<'ADMISSIONS' | 'FINANCE_AUDIT' | 'STAFF_REGISTRY' | 'START_ADMISSION'>('ADMISSIONS');

  // Spotlight search filter state
  searchQuery = signal<string>('');

  // Validation touched states
  overrideReasonTouched = signal<boolean>(false);

  // Validation indicators (computed)
  isOverrideReasonInvalid = computed(() => {
    const v = this.overrideReason().trim();
    return this.overrideReasonTouched() && v.length < 5;
  });

  // Manual student details quick editor
  tempGpa = signal<number>(85);
  tempGrade = signal<string>('Kindergarten');

  // Manual exception override justifications text
  overrideReason = signal<string>('');

  // Sidebar activity dropdown state
  showLiveFeed = signal<boolean>(false);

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

  private syncTempGpaAndGrade() {
    // Synchronize selected student detail scores inside sidebar
    computed(() => {
      const student = this.state.selectedStudentCurrentHead();
      if (student) {
        this.tempGpa.set(student.gpaPoints || 85);
        this.tempGrade.set(student.targetGrade || 'Kindergarten');
      }
    });
  }

  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent) {
    // Escape key closes modals safely
    if (event.key === 'Escape') {
      if (this.state.isSpotlightOpen()) {
        this.state.isSpotlightOpen.set(false);
      }
      if (this.state.selectedStudentId()) {
        this.state.selectedStudentId.set(null);
      }
      if (this.state.activeOverrideRequest()) {
        this.state.activeOverrideRequest.set(null);
      }
    }

    // Ctrl + K / Cmd + K spotlight trigger shortcut toggle
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      this.toggleSpotlight();
    }
  }

  onSelectStudent(studentId: string) {
    this.state.selectedStudentId.set(studentId);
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

  // Secure operational session teardown
  async onLogout() {
    await this.authService.logout();
    this.router.navigateByUrl('/login');
  }
}

