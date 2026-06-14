# School Administration Core (EventFlow Console)

Welcome to the **School Administration Core (EventFlow Console)** documentation. This console is a high-performance, reactive, and visually refined administrative hub designed to manage candidate student dossiers, financial audits, staff rosters, and real-time event-sourced streams.

---

## 🎨 System Overview

The administration workspace is built utilizing **Angular 21+**, **Tailwind CSS v4**, and **TypeScript**. It utilizes a strict **Event Sourcing (EventFlow)** architecture where student states are not stored statically, but dynamically reconstructed from sequential immutable event logs. This allows the system to support zero-lag local persistence, audit-compliant security tracking, and instantaneous **Time Travel (historical state replay)**.

---

## 📂 Architecture and Directory Structure

The codebase is organized cleanly to separate state transition logic, user interface presentations, global system variables, and bootstrap files:

```bash
├── .env.example                # Example environment variable declarations
├── .gitignore                  # Standard developer git exclusions (now ignoring lockfiles)
├── .postcssrc.json             # PostCSS utility configuration for Tailwind CSS v4
├── angular.json                # Angular multi-workspace definitions (analytics disabled)
├── eslint.config.js            # Unified typescript & angular styling linter rule set
├── metadata.json               # Frame security, permissions, and app naming variables
├── package.json                # Project dependencies, build systems, and script managers
├── tsconfig.json               # Global strict-mode TypeScript compilation configurations
│
└── src/                        # Primary frontend source directory
    ├── globals.d.ts            # Global ambient type overrides for runtime configurations
    ├── index.html              # Core application frame header and root tag placeholder
    ├── main.ts                 # Clean bootstrapping script (triggers Zoneless Angular)
    ├── styles.css              # Main global stylesheets with Google Fonts imports
    │
    └── app/                    # Primary application source logic
        ├── app.ts              # Native router-outlet entry and frame shell component
        ├── app.html            # Container shell for rendering dashboard modules
        ├── app.css             # Shell styling rules overrides
        ├── app.config.ts       # Application bootstraps: providers, routing modules
        ├── app.routes.ts       # Configured routes mapped to primary dashboards
        │
        ├── constants/          # Application global templates and static contents
        │   └── app-constants.ts # Central configuration constants (Header Titles, subtitles)
        │
        ├── components/         # Interactive User Interfaces
        │   ├── dashboard-view.ts   # Core controller logic, workspace filters, spotlight searching, new wizard and API trace monitors
        │   ├── dashboard-view.html # Semantic visual layouts, Kanban templates, time-travel timelines, multi-step progress wizard
        │   └── dashboard-view.css  # Component-level styling overrides
        │
        └── services/           # Sourced Data Management
            └── admin-state.ts  # Redux-equivalent event reducer, API simulation loops, live logs generators
```

---

## 📝 School Enrollment & Admissions Wizard (Swagger Compliant)

To support secure registration workflows, the platform includes a wizard aligned with a **Swagger-specified CQRS API design**. It interacts directly with production-ready endpoints hosted on the **Node Express Backend Server (`server.ts`)**:

### 1. `POST /api/admissions/start`
*   **Action**: Opens a student applicant dossier inside the server's in-memory registration tables and triggers immediate business event flows.
*   **Request Envelope**:
    ```json
    {
      "kidFullName": "Siddharth Patel",
      "dateOfBirth": "2021-04-12",
      "grade": "Kindergarten",
      "academicYear": "2026-2027"
    }
    ```
*   **Response Envelope** (201 Created):
    ```json
    {
      "admissionId": "S-106",
      "kidFullName": "Siddharth Patel",
      "status": "APPLICATION_STARTED",
      "startedAt": "2026-06-14T08:00:00.000Z"
    }
    ```
*   **Invariants Checked**: Age and registration deadlines are validated immediately upon dossier initialization. If invalid, the system automatically appends a `BusinessInvariantsEvaluated` event capturing criteria violations.

### 2. `POST /api/admissions/{id}/guardian`
*   **Action**: Registers parent, legal guardian, or billing guarantor contact details.
*   **Request Envelope**:
    ```json
    {
      "fullName": "Ramesh Patel",
      "relationship": "Father",
      "phoneNumber": "+1 (555) 304-9843",
      "email": "ramesh.patel@email.com",
      "isPrimary": true
    }
    ```
*   **Response Envelope** (200 OK):
    ```json
    {
      "admissionId": "S-106",
      "guardianFullName": "Ramesh Patel",
      "isPrimary": true,
      "message": "Guarantor contact associations built successfully for DossierID S-106."
    }
    ```

### 3. `POST /api/admissions/{id}/submit`
*   **Action**: Formally files the completed dossier. Replicates raw stream data into read model projections and moves the candidate into the `DOCUMENTS_UPLOADED` queue for administrative evaluation.
*   **Request Envelope**: `{}` (Empty JSON body)
*   **Response Envelope** (200 OK):
    ```json
    {
      "admissionId": "S-106",
      "status": "DOCUMENTS_UPLOADED",
      "submittedAt": "2026-06-14T08:05:00.000Z",
      "message": "Application dossier S-106 successfully finalized and pushed into Admissions review queue."
    }
    ```

---

## ⚡ Real-Time API Trace Console

To assist developers in auditing command pipelines, a **Swagger API Trace Console** is built alongside the wizard. 
*   **Instant Verification**: Displays exact request payload JSON structures sent to `/api/admissions/...` and corresponding structured server responses.
*   **Interactive Design**: Fully scrollable, styled with clean syntax blocks using `JetBrains Mono` display grids, custom JSON-copy properties, and reactive log-timestamp tags. 

---

## 📡 Data Source & State Management (Event Sourcing)

Unlike traditional database structures that simply record current table rows, the core data-source pattern in `admin-state.ts` is **Event Sourced**:

### 1. The Sourced Event Stream
Each student is identified by an aggregate ID (`S-101`, `S-102`, etc.) which maps to an array of **`StreamEvent`** payloads. Supported system events:
*   `StudentApplicationStarted`: Registers name, DOB, target entry grade.
*   `StudentDocumentsUploaded`: Updates arrays of credential verification status (Birth Certificate, Proof of Residency, Immunizations).
*   `BusinessInvariantsEvaluated`: Applies strict validation rules (e.g., minimum age threshold, document presence).
*   `InvariantExceptionOverridden`: Records emergency overrides with manual justification, actor, and bypass timestamps.
*   `AdmissionCommandPushed`: Transitions candidates across Kanban categories (`APPLICATION_STARTED`, `DOCUMENTS_UPLOADED`, `REVIEWING_INVARIANTS`, `APPROVED`).

### 2. Live State Reconstruction
The system features two computed views:
*   **`selectedStudentCurrentHead`**: Resolves to the absolute current HEAD version of a student's active aggregate.
*   **`selectedStudentView`**: Resolves *dynamically* based on the `timeTravelVersion` slider. If an administrator travels backwards in time, the service reconstructs the student's fields (such as document approvals or invariant flags) by replaying sequence numbers up to that selection.

---

## 🔗 Live Connectivity and Signal Synchronization

### 📶 Local Simulation Loops
The service sets up persistent intervals simulating incoming telemetry, registration audits, or parent status updates. Spontaneous security events or invoice registration notifications automatically push to a **Log Monitor** to feed the real-time pipeline.

### ⚡ Angular Signals State Machine
Data binding inside controllers relies entirely on native Angular signals:
1.  **State Signals**: `students()`, `eventStreams()`, and `broadcasts()` are reactive write-models.
2.  **Computed Selectors**: Views utilize memoized, highly performant `computed()` queries (`selectedStudentView()`, `filteredStudents()`) to re-render tables and headers without change detection cycles.
3.  **Zoneless Rendering**: The app disables traditional zone-based dirty checks (`zone.js`), resulting in incredibly responsive UI rendering and light footprint.

---

## 🛠️ Modifying Global Configurations

Global variables, titles, and layout regions are isolated inside the **Constants file**:
`/src/app/constants/app-constants.ts`

To modify the admin site header title or system subtitles, edit the structure inside `APP_CONFIG`:
```typescript
export const APP_CONFIG = {
  header: {
    title: 'School Administration Core',
    subtitle: 'EVENTFLOW LOG ENGINE • SECURE CONSOLE LIVE (REGION: CL-RUN)'
  }
};
```
These parameters bind directly to the templates, preserving a single source of truth across the workspace.
