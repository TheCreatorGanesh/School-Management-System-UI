import { Injectable, signal, computed } from '@angular/core';

export interface Student {
  id: string;
  name: string;
  age: number;
  dob: string;
  targetGrade: string;
  gpaPoints: number; // Admission points
  assignedStaff: string;
  documents: { name: string; status: 'PENDING' | 'REJECTED' | 'OK' }[];
  invariantsValid: boolean;
  violationDetails?: string;
  status: 'APPLICATION_STARTED' | 'DOCUMENTS_UPLOADED' | 'REVIEWING_INVARIANTS' | 'APPROVED';
  aggregateVersion: number;
  hasBypass: boolean;
  bypassJustification?: string;
  bypassActor?: string;
  saving?: boolean; // Optimistic logic saving state
}

export interface StreamEvent {
  aggregateSequenceNumber: number;
  event: string;
  date: string;
  actor: string;
  description: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any;
}

export interface BroadcastNotification {
  id: string;
  timestamp: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'OVERRIDE';
  actor?: string;
  category: string;
}

export interface Staff {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
}

export interface Parent {
  id: string;
  name: string;
  children: string[];
  contact: string;
  email: string;
}

export interface Invoice {
  id: string;
  studentName: string;
  item: string;
  amount: number;
  dueDate: string;
  status: 'UNPAID' | 'OVERDUE' | 'DRAFT';
}

@Injectable({
  providedIn: 'root'
})
export class AdminState {
  // Primary Sourced State Pools
  students = signal<Student[]>([]);
  eventStreams = signal<Record<string, StreamEvent[]>>({}); // Keyed by studentId
  broadcasts = signal<BroadcastNotification[]>([]);
  
  // Auxiliary Read Models
  staff = signal<Staff[]>([]);
  parents = signal<Parent[]>([]);
  invoices = signal<Invoice[]>([]);

  // UI Interactive States
  selectedStudentId = signal<string | null>(null);
  timeTravelVersion = signal<number | null>(null); // Null means viewing current head
  isSpotlightOpen = signal<boolean>(false);
  
  // Pending override flow
  activeOverrideRequest = signal<{
    studentId: string;
    studentName: string;
    targetStatus: Student['status'];
    ruleViolated: string;
    originalStatus: Student['status'];
  } | null>(null);

  // Computed state for the currently active student view (applies Time Travel values if active)
  selectedStudentCurrentHead = computed(() => {
    const sId = this.selectedStudentId();
    if (!sId) return null;
    return this.students().find(s => s.id === sId) || null;
  });

  selectedStudentView = computed(() => {
    const current = this.selectedStudentCurrentHead();
    if (!current) return null;

    const version = this.timeTravelVersion();
    if (version === null || version === current.aggregateVersion) {
      return current;
    }

    // Reconstruction from Event Stream history for Time Travel
    const stream = this.eventStreams()[current.id] || [];
    if (stream.length === 0) return current;

    // Build historical representation from v1 up to requested version
    const historical: Student = {
      id: current.id,
      name: '',
      age: 0,
      dob: '',
      targetGrade: '',
      gpaPoints: 50,
      assignedStaff: 'System',
      documents: [],
      invariantsValid: true,
      status: 'APPLICATION_STARTED',
      aggregateVersion: version,
      hasBypass: false
    };

    // Sequentially apply event pay-loads in historical order
    const orderedEvents = [...stream]
      .sort((a, b) => a.aggregateSequenceNumber - b.aggregateSequenceNumber)
      .filter(e => e.aggregateSequenceNumber <= version);

    for (const ev of orderedEvents) {
      if (ev.event === 'StudentApplicationStarted') {
        historical.name = ev.payload.name || historical.name;
        historical.dob = ev.payload.dob || historical.dob;
        historical.age = ev.payload.age || historical.age;
        historical.targetGrade = ev.payload.targetGrade || historical.targetGrade;
      } else if (ev.event === 'StudentDocumentsUploaded') {
        historical.documents = ev.payload.documents || [];
      } else if (ev.event === 'BusinessInvariantsEvaluated') {
        historical.invariantsValid = ev.payload.invariantsValid;
        historical.violationDetails = ev.payload.violationDetails;
      } else if (ev.event === 'InvariantExceptionOverridden') {
        historical.hasBypass = true;
        historical.bypassJustification = ev.payload.justification;
        historical.bypassActor = ev.payload.actor;
        historical.invariantsValid = true; // Bypassed
      } else if (ev.event === 'AdmissionCommandPushed') {
        historical.status = ev.payload.statusTriggered;
      }
    }

    historical.aggregateVersion = version;
    return historical;
  });

  constructor() {
    this.seedInitialData();

    // Spawn real-time simulation interval (ASP.NET SignalR / Kafka events simulations)
    setInterval(() => {
      this.generateLiveSpontaneousBroadcast();
    }, 28000);
  }

  private seedInitialData() {
    // 1. Core registrars & Staff Pool
    const staffPool: Staff[] = [
      { id: 'ST-201', name: 'Marcus Brody', role: 'Principal & Director', department: 'Executive Board', email: 'm.brody@admin-academy.org' },
      { id: 'ST-202', name: 'Sarah Jenkins', role: 'Senior Registrar', department: 'Admissions Office', email: 's.jenkins@admin-academy.org' },
      { id: 'ST-203', name: 'Jane Doe', role: 'Enrollment Coordinator', department: 'Admissions Office', email: 'j.doe@admin-academy.org' },
      { id: 'ST-204', name: 'Elena Petrova', role: 'Bursar & Finance Lead', department: 'Finance & Treasury', email: 'e.petrova@admin-academy.org' }
    ];
    this.staff.set(staffPool);

    // 2. Parents Pool
    const parentsPool: Parent[] = [
      { id: 'P-501', name: 'Arthur Vance', children: ['S-101', 'S-102', 'S-104'], contact: '+1 (555) 901-4432', email: 'art.vance@vanceindustries.com' },
      { id: 'P-502', name: 'Genevieve Thompson', children: ['S-103'], contact: '+1 (555) 231-1189', email: 'gthompson@gmail.com' },
      { id: 'P-503', name: 'Srinivas Patel', children: ['S-105'], contact: '+1 (555) 304-9988', email: 'srinivas.p@pateltech.co' }
    ];
    this.parents.set(parentsPool);

    // 3. Unpaid Invoices
    const invoicesPool: Invoice[] = [
      { id: 'INV-2026-004', studentName: 'Julian Vance', item: '1st Quarter Administration Matriculation Fee', amount: 1250.00, dueDate: '2026-06-01', status: 'OVERDUE' },
      { id: 'INV-2026-009', studentName: 'Liam Thompson', item: 'Cognitive Placement Diagnostic Assessment Booking', amount: 200.00, dueDate: '2026-06-20', status: 'UNPAID' },
      { id: 'INV-2026-015', studentName: 'Siddharth Patel', item: 'Learning Laboratory Materials Deposit & Devices', amount: 450.00, dueDate: '2026-07-01', status: 'DRAFT' }
    ];
    this.invoices.set(invoicesPool);

    // 4. Initial Event Streams for Students (Sourced State)
    const streams: Record<string, StreamEvent[]> = {
      'S-101': [
        {
          aggregateSequenceNumber: 1,
          event: 'StudentApplicationStarted',
          date: '2026-06-02T08:15:22-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Administrative application file initiated for Julian Vance.',
          payload: { name: 'Julian Vance', dob: '2020-03-12', age: 6, targetGrade: '1st Grade' }
        },
        {
          aggregateSequenceNumber: 2,
          event: 'StudentDocumentsUploaded',
          date: '2026-06-03T10:45:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Birth Certificate, Housing Affidavits and Immunization ledger scanned & logged.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Immunization Ledger', status: 'OK' }
          ]}
        },
        {
          aggregateSequenceNumber: 3,
          event: 'BusinessInvariantsEvaluated',
          date: '2026-06-03T10:45:10-07:00',
          actor: 'System Engine (Validator)',
          description: 'Invariants checked. Candidate satisfies minimal age and fully submitted core files.',
          payload: { invariantsValid: true, violationDetails: undefined }
        },
        {
          aggregateSequenceNumber: 4,
          event: 'AdmissionCommandPushed',
          date: '2026-06-05T13:20:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Moved candidate status to DOCUMENTS_UPLOADED after physical audit.',
          payload: { statusTriggered: 'DOCUMENTS_UPLOADED' }
        }
      ],
      'S-102': [
        {
          aggregateSequenceNumber: 1,
          event: 'StudentApplicationStarted',
          date: '2026-06-05T09:12:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Application file logged for Eleanor Vance.',
          payload: { name: 'Eleanor Vance', dob: '2021-02-28', age: 5, targetGrade: 'Kindergarten' }
        },
        {
          aggregateSequenceNumber: 2,
          event: 'StudentDocumentsUploaded',
          date: '2026-06-06T11:00:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Received partial packet: Birth Certificate logged. Medical details missing panel B.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Immunization Ledger', status: 'PENDING' }
          ]}
        },
        {
          aggregateSequenceNumber: 3,
          event: 'BusinessInvariantsEvaluated',
          date: '2026-06-06T11:00:05-07:00',
          actor: 'System Engine (Validator)',
          description: 'Invariants run: FAILED on Missing Immunization Panel B Verification Rule.',
          payload: { invariantsValid: false, violationDetails: 'Incomplete Medical Record Rule (Policy INF-404): Immunization Panel B reports no verified clinical sticker.' }
        }
      ],
      'S-103': [
        {
          aggregateSequenceNumber: 1,
          event: 'StudentApplicationStarted',
          date: '2026-05-10T14:30:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Application started by Parent. Liam Thompson: DOB 2021-07-15. Express interest in early entrance.',
          payload: { name: 'Liam Thompson', dob: '2021-07-15', age: 4, targetGrade: 'Kindergarten' }
        },
        {
          aggregateSequenceNumber: 2,
          event: 'StudentDocumentsUploaded',
          date: '2026-05-15T16:05:00-07:00',
          actor: 'Jane Doe (Enrollment Coordinator)',
          description: 'Verified Birth certificate, healthcare clearance, Pre-K report card.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Pre-K Report & Portfolio', status: 'OK' }
          ]}
        },
        {
          aggregateSequenceNumber: 3,
          event: 'BusinessInvariantsEvaluated',
          date: '2026-05-15T16:05:08-07:00',
          actor: 'System Engine (Validator)',
          description: 'Invariants checked. Critical rule violation discovered: Kindergarten entry age is minimum 5. Candidate is 4 years, 11 months.',
          payload: { invariantsValid: false, violationDetails: 'Age Limit Invariant (Policy KNG-784): Candidate is 4 years and 11 months old. Entry threshold is 5 years on September 1st.' }
        },
        {
          aggregateSequenceNumber: 4,
          event: 'AdmissionCommandPushed',
          date: '2026-06-01T11:00:00-07:00',
          actor: 'Marcus Brody (Director)',
          description: 'Pushed student stream block into Reviewing Invariants to trigger administrative manual bypass sequence.',
          payload: { statusTriggered: 'REVIEWING_INVARIANTS' }
        }
      ],
      'S-104': [
        {
          aggregateSequenceNumber: 1,
          event: 'StudentApplicationStarted',
          date: '2026-05-01T09:00:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Matriculation dossier opened for Beatrice Vance.',
          payload: { name: 'Beatrice Vance', dob: '2020-01-14', age: 6, targetGrade: '1st Grade' }
        },
        {
          aggregateSequenceNumber: 2,
          event: 'StudentDocumentsUploaded',
          date: '2026-05-02T15:10:00-07:00',
          actor: 'Sarah Jenkins (Registrar)',
          description: 'Identity files, immunization metrics, and prior transcript logs parsed.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'OK' },
            { name: 'Prior Schooling Report', status: 'OK' }
          ]}
        },
        {
          aggregateSequenceNumber: 3,
          event: 'BusinessInvariantsEvaluated',
          date: '2026-05-02T15:10:15-07:00',
          actor: 'System Engine (Validator)',
          description: 'All system checks return SUCCESS. Normal path evaluated.',
          payload: { invariantsValid: true }
        },
        {
          aggregateSequenceNumber: 4,
          event: 'AdmissionCommandPushed',
          date: '2026-05-05T13:00:00-07:00',
          actor: 'Jane Doe',
          description: 'Pushed candidate to REVIEWING_INVARIANTS.',
          payload: { statusTriggered: 'REVIEWING_INVARIANTS' }
        },
        {
          aggregateSequenceNumber: 5,
          event: 'AdmissionCommandPushed',
          date: '2026-05-06T10:45:00-07:00',
          actor: 'Marcus Brody (Director)',
          description: 'Approved candidate file permanently. Stream completed.',
          payload: { statusTriggered: 'APPROVED' }
        }
      ],
      'S-105': [
        {
          aggregateSequenceNumber: 1,
          event: 'StudentApplicationStarted',
          date: '2026-06-10T14:40:00-07:00',
          actor: 'Jane Doe',
          description: 'New digital file initialized for Siddharth Patel.',
          payload: { name: 'Siddharth Patel', dob: '2021-04-18', age: 5, targetGrade: 'Kindergarten' }
        },
        {
          aggregateSequenceNumber: 2,
          event: 'StudentDocumentsUploaded',
          date: '2026-06-11T12:00:00-07:00',
          actor: 'Jane Doe',
          description: 'Uploaded birth certificate, pending proof of residency verified.',
          payload: { documents: [
            { name: 'Birth Certificate', status: 'OK' },
            { name: 'Proof of Residency', status: 'PENDING' }
          ]}
        },
        {
          aggregateSequenceNumber: 3,
          event: 'BusinessInvariantsEvaluated',
          date: '2026-06-11T12:00:10-07:00',
          actor: 'System Engine',
          description: 'Failed check on Proof of Residency file validity.',
          payload: { invariantsValid: false, violationDetails: 'Residency Verification Invariant: Residency utility bills missing or in parent name variations.' }
        }
      ]
    };
    this.eventStreams.set(streams);

    // 5. Construct current Student Read model from Events streams
    const computedStudents: Student[] = [];
    for (const sId of Object.keys(streams)) {
      computedStudents.push(this.reconstructCurrentState(sId, streams[sId]));
    }
    this.students.set(computedStudents);

    // 6. Spawn Broadcast logs
    const initialBroadcasts: BroadcastNotification[] = [
      {
        id: 'B-001',
        timestamp: '2026-06-13T22:01:00-07:00',
        message: 'Aggregates synchrony confirmed at sequence v5498.',
        type: 'INFO',
        category: 'SYSTEM'
      },
      {
        id: 'B-002',
        timestamp: '2026-06-13T22:15:30-07:00',
        message: 'New application docket registered automatically for candidate Siddharth Patel (Pre-K).',
        type: 'SUCCESS',
        category: 'ADMISSIONS',
        actor: 'Jane Doe'
      },
      {
        id: 'B-003',
        timestamp: '2026-06-13T22:20:44-07:00',
        message: 'System critical flag: age rule violation captured for child Liam Thompson.',
        type: 'WARNING',
        category: 'BUSINESS_INVARIANT'
      }
    ];
    this.broadcasts.set(initialBroadcasts);
  }

  // Reconstructs current HEAD state of a student from their history log
  private reconstructCurrentState(studentId: string, history: StreamEvent[]): Student {
    const sorted = [...history].sort((a, b) => a.aggregateSequenceNumber - b.aggregateSequenceNumber);
    const head: Student = {
      id: studentId,
      name: '',
      age: 0,
      dob: '',
      targetGrade: '',
      gpaPoints: 85,
      assignedStaff: 'Unassigned',
      documents: [],
      invariantsValid: true,
      status: 'APPLICATION_STARTED',
      aggregateVersion: sorted.length,
      hasBypass: false
    };

    // Inject individual stats
    if (studentId === 'S-101') { head.gpaPoints = 94; head.assignedStaff = 'Sarah Jenkins'; }
    if (studentId === 'S-102') { head.gpaPoints = 88; head.assignedStaff = 'Sarah Jenkins'; }
    if (studentId === 'S-103') { head.gpaPoints = 98; head.assignedStaff = 'Marcus Brody'; }
    if (studentId === 'S-104') { head.gpaPoints = 99; head.assignedStaff = 'Marcus Brody'; }
    if (studentId === 'S-105') { head.gpaPoints = 91; head.assignedStaff = 'Jane Doe'; }

    for (const ev of sorted) {
      if (ev.event === 'StudentApplicationStarted') {
        head.name = ev.payload.name || head.name;
        head.dob = ev.payload.dob || head.dob;
        head.age = ev.payload.age || head.age;
        head.targetGrade = ev.payload.targetGrade || head.targetGrade;
      } else if (ev.event === 'StudentDocumentsUploaded') {
        head.documents = ev.payload.documents || [];
      } else if (ev.event === 'BusinessInvariantsEvaluated') {
        head.invariantsValid = ev.payload.invariantsValid;
        head.violationDetails = ev.payload.violationDetails;
      } else if (ev.event === 'InvariantExceptionOverridden') {
        head.hasBypass = true;
        head.bypassJustification = ev.payload.justification;
        head.bypassActor = ev.payload.actor;
        head.invariantsValid = true; // Overridden rules pass evaluation
      } else if (ev.event === 'AdmissionCommandPushed') {
        head.status = ev.payload.statusTriggered;
      }
    }

    head.aggregateVersion = sorted.length;
    return head;
  }

  // Generate a random back-end event to keep the console alive
  private generateLiveSpontaneousBroadcast() {
    const eventPools: { message: string, type: 'INFO' | 'SUCCESS' | 'WARNING', category: string, actor: string }[] = [
      { message: 'Bulk invoicing sync complete: 18 billing statements distributed.', type: 'SUCCESS', category: 'FINANCIALS', actor: 'Elena Petrova' },
      { message: 'EventStore checkpoint archived at Block #12932.', type: 'INFO', category: 'EVENT_STORE', actor: 'System Core' },
      { message: 'Registrar Sarah Jenkins initiated physical address affidavit audit across Grade 1 Applicants.', type: 'INFO', category: 'ADMISSIONS', actor: 'Sarah Jenkins' },
      { message: 'Financial exception flagged: Invoice INV-2026-004 now exceeds 12-day grace period notice.', type: 'WARNING', category: 'FINANCIALS', actor: 'Elena Petrova' },
      { message: 'New lead ledger generated online from prospective Student Candise Miller (Kindergarten).', type: 'SUCCESS', category: 'ADMISSIONS', actor: 'System Core' },
      { message: 'Classroom capacity warning: Grade 1 Placement caps approaching 96% of limit guidelines.', type: 'WARNING', category: 'CAPACITY', actor: 'Marcus Brody' }
    ];

    const pick = eventPools[Math.floor(Math.random() * eventPools.length)];
    const id = `B-${Math.floor(Math.random() * 1000) + 100}`;
    const newBroadcast: BroadcastNotification = {
      id,
      timestamp: new Date().toISOString(),
      message: pick.message,
      type: pick.type,
      category: pick.category,
      actor: pick.actor
    };

    this.broadcasts.update(old => [newBroadcast, ...old].slice(0, 50));
  }

  // Triggered manually to mimic user action events
  addManualBroadcast(message: string, type: 'INFO' | 'SUCCESS' | 'WARNING' | 'OVERRIDE', category = 'ADMISSIONS', actor = 'Marcus Brody') {
    const id = `B-${Math.floor(Math.random() * 1000) + 500}`;
    const newB: BroadcastNotification = {
      id,
      timestamp: new Date().toISOString(),
      message,
      type,
      category,
      actor
    };
    this.broadcasts.update(old => [newB, ...old]);
  }

  // Selects student in general layout & resets version preview to current head
  selectStudent(studentId: string | null) {
    this.selectedStudentId.set(studentId);
    this.timeTravelVersion.set(null); // Reset travel head to actual current state
  }

  // Shifts timeline visual state
  travelToVersion(ver: number | null) {
    this.timeTravelVersion.set(ver);
  }

  // Drag and drop Optimistic action dispatcher
  moveStudentStatusOptimistic(studentId: string, targetStatus: Student['status']) {
    const student = this.students().find(s => s.id === studentId);
    if (!student) return;

    const originalStatus = student.status;
    if (originalStatus === targetStatus) return;

    // RULE AUDIT INVARIANT EVALUATION BEFORE MOVING TO "APPROVED" or "REVIEWING_INVARIANTS"
    if ((targetStatus === 'REVIEWING_INVARIANTS' || targetStatus === 'APPROVED') && 
        !student.invariantsValid && !student.hasBypass) {
      
      // BLOCKED BY BUSINESS INVARIANT VIOLATION! We require an Override Exception justification first.
      const rule = student.violationDetails || 'Academic/Physical Invariant Checklist Failure';
      
      // Trigger the slide-over override modal state instead of allowing raw move!
      this.activeOverrideRequest.set({
        studentId,
        studentName: student.name,
        targetStatus,
        ruleViolated: rule,
        originalStatus
      });
      
      // Inform the developer-user about the blocked rule & modal trigger
      this.addManualBroadcast(
        `Optimistic Block: Command Refused. Student ${student.name} violates business rules. Override triggered!`,
        'WARNING',
        'INVARIANT_RULE',
        'System Validator'
      );
      return;
    }

    // Otherwise, execute OPTIMISTIC TRANSITION instantly!
    this.students.update(all => all.map(s => {
      if (s.id === studentId) {
        return { ...s, status: targetStatus, saving: true };
      }
      return s;
    }));

    this.addManualBroadcast(
      `Optimistic UI dispatch: Executing Command [PushStatusTo -> ${targetStatus}] for candidate ${student.name}.`,
      'INFO',
      'EVENT_FLOW',
      'System CommandBus'
    );

    // Simulate 1.2s delay for event store acknowledgement and EventFlow aggregate commit
    setTimeout(() => {
      // Complete optimistic validation
      this._commitStatusMove(studentId, targetStatus, originalStatus);
    }, 1200);
  }

  private _commitStatusMove(studentId: string, targetStatus: Student['status'], originalStatus: Student['status']) {
    // Standard successful simulation
    this.students.update(all => all.map(s => {
      if (s.id === studentId) {
        // Build new aggregate version event
        const stream = this.eventStreams()[studentId] || [];
        const nextVer = stream.length + 1;
        const commitEvent: StreamEvent = {
          aggregateSequenceNumber: nextVer,
          event: 'AdmissionCommandPushed',
          date: new Date().toISOString(),
          actor: 'Marcus Brody (Principal)',
          description: `Pushed student admission pipeline location from ${originalStatus} to ${targetStatus} successfully.`,
          payload: { statusTriggered: targetStatus }
        };

        // Append to stream
        this.eventStreams.update(allStreams => ({
          ...allStreams,
          [studentId]: [...(allStreams[studentId] || []), commitEvent]
        }));

        this.addManualBroadcast(
          `Aggregate Sequence EventFlow success: Committed revision #${nextVer} for applicant ${s.name}.`,
          'SUCCESS',
          'EVENT_FLOW',
          'EventFlow Engine'
        );

        return { ...s, status: targetStatus, saving: false, aggregateVersion: nextVer };
      }
      return s;
    }));
  }

  // Roll back drag due to manual cancellation or simulated core error
  rollbackOptimisticDrag(studentId: string, originalStatus: Student['status'], errMessage: string) {
    this.students.update(all => all.map(s => {
      if (s.id === studentId) {
        return { ...s, status: originalStatus, saving: false };
      }
      return s;
    }));

    this.addManualBroadcast(
      `Transaction Rollback: Reverted status to [${originalStatus}]. Reason: ${errMessage}`,
      'WARNING',
      'EVENT_FLOW',
      'System CommandBus'
    );
  }

  // Process the administrative override manual bypass
  submitExceptionOverride(justification: string) {
    const request = this.activeOverrideRequest();
    if (!request) return;

    const { studentId, studentName, targetStatus, originalStatus } = request;
    this.activeOverrideRequest.set(null); // close override slide-over

    this.students.update(all => all.map(s => {
      if (s.id === studentId) {
        const stream = this.eventStreams()[studentId] || [];
        
        // 1. Generate override bypass event
        const bypassVer = stream.length + 1;
        const bypassEvent: StreamEvent = {
          aggregateSequenceNumber: bypassVer,
          event: 'InvariantExceptionOverridden',
          date: new Date().toISOString(),
          actor: 'Marcus Brody (Director)',
          description: 'Administrative core override enacted by Principal.',
          payload: { rule_id: request.ruleViolated, justification, actor: 'Marcus Brody (Director)' }
        };

        // 2. Generate move status event
        const moveVer = bypassVer + 1;
        const moveEvent: StreamEvent = {
          aggregateSequenceNumber: moveVer,
          event: 'AdmissionCommandPushed',
          date: new Date().toISOString(),
          actor: 'Marcus Brody (Director)',
          description: `Pushed student in policy bypass state from ${originalStatus} to ${targetStatus}.`,
          payload: { statusTriggered: targetStatus }
        };

        // Append both events to Event stream
        const updatedStream = [...stream, bypassEvent, moveEvent];
        this.eventStreams.update(allStreams => ({
          ...allStreams,
          [studentId]: updatedStream
        }));

        this.addManualBroadcast(
          `OVERRIDE REGISTERED: Policy bypass authorized for ${studentName}. Log v#${moveVer} generated.`,
          'OVERRIDE',
          'POLICY_BYPASS',
          'Marcus Brody'
        );

        return {
          ...s,
          status: targetStatus,
          hasBypass: true,
          bypassJustification: justification,
          bypassActor: 'Marcus Brody (Director)',
          invariantsValid: true, // Soft-cleared
          aggregateVersion: moveVer,
          saving: false
        };
      }
      return s;
    }));

    // Select the overridden student to instantly inspect their timeline!
    this.selectStudent(studentId);
  }

  // Cancel flow & rollback
  cancelExceptionOverride() {
    const request = this.activeOverrideRequest();
    if (!request) return;

    const { studentId, originalStatus, studentName } = request;
    this.activeOverrideRequest.set(null);

    this.rollbackOptimisticDrag(
      studentId, 
      originalStatus, 
      `Administrative override declined or dismissed for ${studentName}. Pipeline state reverted.`
    );
  }

  // Administrative Quick Actions (In-page data modifiers)
  updateStudentNotes(studentId: string, updatedGPA: number, selectedGrade: string) {
    this.students.update(all => all.map(s => {
      if (s.id === studentId) {
        const stream = this.eventStreams()[studentId] || [];
        const nextVer = stream.length + 1;

        const updateEvent: StreamEvent = {
          aggregateSequenceNumber: nextVer,
          event: 'StudentDetailsModified',
          date: new Date().toISOString(),
          actor: 'Sarah Jenkins (Registrar)',
          description: `Details manual update: TargetGrade set to ${selectedGrade}, Admission Score set to ${updatedGPA}.`,
          payload: { targetGrade: selectedGrade, gpaPoints: updatedGPA }
        };

        this.eventStreams.update(allStreams => ({
          ...allStreams,
          [studentId]: [...(allStreams[studentId] || []), updateEvent]
        }));

        this.addManualBroadcast(
          `Record updated: ${s.name} metrics recalibrated. Aggregate v${nextVer} synced.`,
          'SUCCESS',
          'DATABASE_REWRITE',
          'Sarah Jenkins'
        );

        return {
          ...s,
          gpaPoints: updatedGPA,
          targetGrade: selectedGrade,
          aggregateVersion: nextVer
        };
      }
      return s;
    }));
  }

  // Quick Action: Add new candidate student
  addQuickStudentCandidate(name: string, age: number, dob: string, targetGrade: string) {
    const id = `S-${100 + this.students().length + 1}`;
    
    // Invariants check
    const invariantsValid = age >= 5;
    const violationDetails = invariantsValid 
      ? undefined 
      : 'Age Limit Invariant (Policy KNG-784): Candidate is under 5 years old on September 1st bounds.';

    const initialEvent: StreamEvent = {
      aggregateSequenceNumber: 1,
      event: 'StudentApplicationStarted',
      date: new Date().toISOString(),
      actor: 'Marcus Brody (Director)',
      description: `Manual registrar creation of profile docket for ${name}.`,
      payload: { name, dob, age, targetGrade }
    };

    const evaluatedEvent: StreamEvent = {
      aggregateSequenceNumber: 2,
      event: 'BusinessInvariantsEvaluated',
      date: new Date().toISOString(),
      actor: 'System Engine',
      description: invariantsValid 
        ? 'Automated sanity check returned valid criteria.' 
        : `Age requirements audit flag: Candidate is ${age} years old.`,
      payload: { invariantsValid, violationDetails }
    };

    this.eventStreams.update(old => ({
      ...old,
      [id]: [initialEvent, evaluatedEvent]
    }));

    const newStudent: Student = {
      id,
      name,
      age,
      dob,
      targetGrade,
      gpaPoints: 85,
      assignedStaff: 'Marcus Brody',
      documents: [
        { name: 'Birth Certificate', status: 'OK' },
        { name: 'Proof of Residency', status: 'PENDING' }
      ],
      invariantsValid,
      violationDetails,
      status: 'APPLICATION_STARTED',
      aggregateVersion: 2,
      hasBypass: false
    };

    this.students.update(old => [...old, newStudent]);
    this.addManualBroadcast(
      `New dossier initialized: [${id}] ${name} registered. Status: Application Started.`,
      'SUCCESS',
      'ADMISSIONS',
      'Marcus Brody'
    );

    this.selectStudent(id);
  }

  // --- CQRS EventFlow Admissions API Implementations (Swagger-compliant) ---

  startAdmissionSimulation(req: { kidFullName: string; dateOfBirth: string; grade: string; academicYear: string }) {
    // Generate simulated DB admission ID S-XXX to map directly with core students sequence
    const id = `S-${100 + this.students().length + 1}`;
    
    // Parse age from dateOfBirth
    const birthYear = new Date(req.dateOfBirth).getFullYear();
    const currentYear = new Date().getFullYear();
    let computedAge = currentYear - birthYear;
    if (computedAge < 0) computedAge = 5; // fallback safety

    // Invariants evaluation
    const invariantsValid = computedAge >= 5;
    const violationDetails = invariantsValid 
      ? undefined 
      : `Age Limit Invariant (Policy KNG-784): Candidate is ${computedAge} yrs old. Requirement is age >= 5 for Kindergarten entry.`;

    const initialEvent: StreamEvent = {
      aggregateSequenceNumber: 1,
      event: 'StudentApplicationStarted',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Public user initiated CQRS transaction command 'StartAdmissionCommand' for ${req.kidFullName}.`,
      payload: { 
        name: req.kidFullName, 
        dob: req.dateOfBirth, 
        age: computedAge, 
        targetGrade: req.grade,
        academicYear: req.academicYear
      }
    };

    const evaluatedEvent: StreamEvent = {
      aggregateSequenceNumber: 2,
      event: 'BusinessInvariantsEvaluated',
      date: new Date().toISOString(),
      actor: 'System Engine (Validator)',
      description: invariantsValid 
        ? 'Automated sanity check returned valid criteria.' 
        : `Age limit verification failed on initial check: age ${computedAge} under policy requirement threshold.`,
      payload: { invariantsValid, violationDetails }
    };

    // Store aggregate sequence streams
    this.eventStreams.update(old => ({
      ...old,
      [id]: [initialEvent, evaluatedEvent]
    }));

    // Insert student dossier in state database
    const newStudent: Student = {
      id,
      name: req.kidFullName,
      age: computedAge,
      dob: req.dateOfBirth,
      targetGrade: req.grade,
      gpaPoints: 75, // Initial entry gpa
      assignedStaff: 'Sarah Jenkins', // Auto-assign Admissions Officer
      documents: [
       { name: 'Birth Certificate', status: 'PENDING' },
       { name: 'Proof of Residency', status: 'PENDING' }
      ],
      invariantsValid,
      violationDetails,
      status: 'APPLICATION_STARTED',
      aggregateVersion: 2,
      hasBypass: false
    };

    this.students.update(old => [...old, newStudent]);

    this.addManualBroadcast(
      `CQRS Hook: API Route POST /api/admissions/start triggered. Student ID ${id} created.`,
      'INFO',
      'API_ENDPOINT',
      'ASP.NET WebAPI Gateway'
    );

    return {
      admissionId: id,
      kidFullName: req.kidFullName,
      status: 'APPLICATION_STARTED',
      startedAt: new Date().toISOString()
    };
  }

  addGuardianSimulation(admissionId: string, req: { fullName: string; relationship: string; phoneNumber: string; email: string; isPrimary: boolean }) {
    // 1. Verify student first
    const student = this.students().find(s => s.id === admissionId);
    if (!student) {
      throw new Error(`AggregateNotFoundError: Application ID ${admissionId} was not found in the EventStore read model registry.`);
    }

    // 2. Log guardian added event to the stream
    const stream = this.eventStreams()[admissionId] || [];
    const nextVer = stream.length + 1;

    const guardianEvent: StreamEvent = {
      aggregateSequenceNumber: nextVer,
      event: 'GuardianContactRegistered',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Added guarantor contact: ${req.fullName} (${req.relationship}) matching Admission ID ${admissionId}.`,
      payload: req
    };

    this.eventStreams.update(allStreams => ({
      ...allStreams,
      [admissionId]: [...(allStreams[admissionId] || []), guardianEvent]
    }));

    // Update student's corresponding aggregate details
    this.students.update(all => all.map(s => {
      if (s.id === admissionId) {
        return { ...s, aggregateVersion: nextVer };
      }
      return s;
    }));

    // 3. Populate or append to Parents database read-model projection
    const parentId = `P-${500 + this.parents().length + 1}`;
    const newParent: Parent = {
      id: parentId,
      name: req.fullName,
      children: [admissionId],
      contact: req.phoneNumber,
      email: req.email
    };

    this.parents.update(old => [...old, newParent]);

    this.addManualBroadcast(
      `API Gateway: /api/admissions/${admissionId}/guardian registered parent guarantor ${req.fullName}.`,
      'SUCCESS',
      'API_ENDPOINT',
      'POST /api/admissions/id/guardian'
    );

    return {
      admissionId,
      guardianFullName: req.fullName,
      isPrimary: req.isPrimary,
      message: `Guarantor contact associations built successfully for DossierID ${admissionId}.`
    };
  }

  submitAdmissionSimulation(admissionId: string) {
    const student = this.students().find(s => s.id === admissionId);
    if (!student) {
      throw new Error(`AggregateNotFoundError: Application ID ${admissionId} was not found.`);
    }

    // Update status to REVIEWING_INVARIANTS / DOCUMENTS_UPLOADED on submit command
    const stream = this.eventStreams()[admissionId] || [];
    const nextVer = stream.length + 1;

    const submitEvent: StreamEvent = {
      aggregateSequenceNumber: nextVer,
      event: 'StudentAdmissionSubmitted',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Formal request submitted to registration board for enrollment sequence.`,
      payload: { submissionStatus: 'DOCUMENTS_UPLOADED' }
    };

    // Also push a command event
    const statusVer = nextVer + 1;
    const statusEvent: StreamEvent = {
      aggregateSequenceNumber: statusVer,
      event: 'AdmissionCommandPushed',
      date: new Date().toISOString(),
      actor: 'System Event Handler',
      description: `Formally transitioned applicant state to DOCUMENTS_UPLOADED due to file submittal.`,
      payload: { statusTriggered: 'DOCUMENTS_UPLOADED' }
    };

    this.eventStreams.update(allStreams => ({
      ...allStreams,
      [admissionId]: [...(allStreams[admissionId] || []), submitEvent, statusEvent]
    }));

    this.students.update(all => all.map(s => {
      if (s.id === admissionId) {
        return { 
          ...s, 
          status: 'DOCUMENTS_UPLOADED', 
          aggregateVersion: statusVer 
        };
      }
      return s;
    }));

    this.addManualBroadcast(
      `CQRS Hook: Formally submitted admission application S-Id ${admissionId} for school board audit.`,
      'SUCCESS',
      'API_ENDPOINT',
      'POST /api/admissions/id/submit'
    );

    return {
      admissionId,
      status: 'DOCUMENTS_UPLOADED',
      submittedAt: new Date().toISOString(),
      message: `Application dossier ${admissionId} successfully finalized and pushed into Admissions review queue.`
    };
  }

  replicateAdmissionStart(id: string, req: { kidFullName: string; dateOfBirth: string; grade: string; academicYear: string }) {
    const birthYear = new Date(req.dateOfBirth).getFullYear();
    const currentYear = new Date().getFullYear();
    let computedAge = currentYear - birthYear;
    if (computedAge < 0) computedAge = 5;

    const invariantsValid = computedAge >= 5;
    const violationDetails = invariantsValid 
      ? undefined 
      : `Age Limit Invariant (Policy KNG-784): Candidate is ${computedAge} yrs old. Requirement is age >= 5 for Kindergarten entry.`;

    const initialEvent: StreamEvent = {
      aggregateSequenceNumber: 1,
      event: 'StudentApplicationStarted',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Public user initiated CQRS transaction command 'StartAdmissionCommand' for ${req.kidFullName}.`,
      payload: { 
        name: req.kidFullName, 
        dob: req.dateOfBirth, 
        age: computedAge, 
        targetGrade: req.grade,
        academicYear: req.academicYear
      }
    };

    const evaluatedEvent: StreamEvent = {
      aggregateSequenceNumber: 2,
      event: 'BusinessInvariantsEvaluated',
      date: new Date().toISOString(),
      actor: 'System Engine (Validator)',
      description: invariantsValid 
        ? 'Automated sanity check returned valid criteria.' 
        : `Age limit verification failed on initial check: age ${computedAge} under policy requirement threshold.`,
      payload: { invariantsValid, violationDetails }
    };

    this.eventStreams.update(old => ({
      ...old,
      [id]: [initialEvent, evaluatedEvent]
    }));

    const newStudent: Student = {
      id,
      name: req.kidFullName,
      age: computedAge,
      dob: req.dateOfBirth,
      targetGrade: req.grade,
      gpaPoints: 75,
      assignedStaff: 'Sarah Jenkins',
      documents: [
       { name: 'Birth Certificate', status: 'PENDING' },
       { name: 'Proof of Residency', status: 'PENDING' }
      ],
      invariantsValid,
      violationDetails,
      status: 'APPLICATION_STARTED',
      aggregateVersion: 2,
      hasBypass: false
    };

    this.students.update(old => [...old, newStudent]);

    this.addManualBroadcast(
      `CQRS Hook: API Route POST /api/admissions/start triggered. Student ID ${id} created.`,
      'INFO',
      'API_ENDPOINT',
      'ASP.NET WebAPI Gateway'
    );

    this.selectStudent(id);
  }

  replicateAddGuardian(admissionId: string, req: { fullName: string; relationship: string; phoneNumber: string; email: string; isPrimary: boolean }) {
    const student = this.students().find(s => s.id === admissionId);
    if (!student) return;

    const stream = this.eventStreams()[admissionId] || [];
    const nextVer = stream.length + 1;

    const guardianEvent: StreamEvent = {
      aggregateSequenceNumber: nextVer,
      event: 'GuardianContactRegistered',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Added guarantor contact: ${req.fullName} (${req.relationship}) matching Admission ID ${admissionId}.`,
      payload: req
    };

    this.eventStreams.update(allStreams => ({
      ...allStreams,
      [admissionId]: [...(allStreams[admissionId] || []), guardianEvent]
    }));

    this.students.update(all => all.map(s => {
      if (s.id === admissionId) {
        return { ...s, aggregateVersion: nextVer };
      }
      return s;
    }));

    const parentId = `P-${500 + this.parents().length + 1}`;
    const newParent: Parent = {
      id: parentId,
      name: req.fullName,
      children: [admissionId],
      contact: req.phoneNumber,
      email: req.email
    };

    this.parents.update(old => [...old, newParent]);

    this.addManualBroadcast(
      `API Gateway: /api/admissions/${admissionId}/guardian registered parent guarantor ${req.fullName}.`,
      'SUCCESS',
      'API_ENDPOINT',
      'POST /api/admissions/id/guardian'
    );
  }

  replicateSubmitAdmission(admissionId: string) {
    const student = this.students().find(s => s.id === admissionId);
    if (!student) return;

    const stream = this.eventStreams()[admissionId] || [];
    const nextVer = stream.length + 1;

    const submitEvent: StreamEvent = {
      aggregateSequenceNumber: nextVer,
      event: 'StudentAdmissionSubmitted',
      date: new Date().toISOString(),
      actor: 'Public Registration Portal (WebAPI)',
      description: `Formal request submitted to registration board for enrollment sequence.`,
      payload: { submissionStatus: 'DOCUMENTS_UPLOADED' }
    };

    const statusVer = nextVer + 1;
    const statusEvent: StreamEvent = {
      aggregateSequenceNumber: statusVer,
      event: 'AdmissionCommandPushed',
      date: new Date().toISOString(),
      actor: 'System Event Handler',
      description: `Formally transitioned applicant state to DOCUMENTS_UPLOADED due to file submittal.`,
      payload: { statusTriggered: 'DOCUMENTS_UPLOADED' }
    };

    this.eventStreams.update(allStreams => ({
      ...allStreams,
      [admissionId]: [...(allStreams[admissionId] || []), submitEvent, statusEvent]
    }));

    this.students.update(all => all.map(s => {
      if (s.id === admissionId) {
        return { 
          ...s, 
          status: 'DOCUMENTS_UPLOADED', 
          aggregateVersion: statusVer 
        };
      }
      return s;
    }));

    this.addManualBroadcast(
      `CQRS Hook: Formally submitted admission application S-Id ${admissionId} for school board audit.`,
      'SUCCESS',
      'API_ENDPOINT',
      'POST /api/admissions/id/submit'
    );
  }
}
