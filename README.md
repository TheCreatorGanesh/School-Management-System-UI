# 🎓 School Admissions Lifecycle Command Center

A modern, highly secure, and elegant admissions and administrative management workspace.

---

## 🚀 Overview

The **School Admissions Lifecycle Command Center** is a full-featured application designed to streamline student admissions, manage staff registries, handle finance audits, and coordinate the complete start-to-finish enrollment lifecycle in a fully responsive, modern interface.

---

## 🛠️ Portals & Domains

The system is organized into decoupled administrative domains:
1.  **Admissions Workspace**: Track and update active student profiles and application progress.
2.  **Finance Audit Realm**: Review ledger transactions, billing parameters, and payment logs.
3.  **Staff Registry**: Comprehensive workspace for institutional rosters, personnel, and roles.
4.  **Admissions Pipeline**: Complete entry pipelines for managing fresh cohorts of students.

---

## 🔒 Authentication & Security

This application features an advanced **Firebase Authentication Client** with built-in reactive signals context and an isolated Local sandbox fallback layer for secure development in any sandbox environment.
For in-depth security analysis, environment keys setup, and architecture diagrams, check the [Firebase Credentials Documentation](./FIREBASE_AUTH.md).

---

## 🔒 Security Architecture: Client-Side Keys vs. Server Secrets

This document addresses a common architectural question: **"The documentation recommends keeping Firebase API keys in a `.env` file, but if this is a frontend application loading in the client's browser, isn't the key still exposed?"**

Here is a comprehensive breakdown of the security design regarding API keys, environment variables, and client-side exposure.

---

### 1. 🔑 Firebase API Keys are Identifiers, Not Core Secrets

Unlike traditional API keys (e.g., OpenAI, Stripe, or Database credentials) which grant **full administrative access**, Firebase API keys function as **Project Identifiers**.

*   **Google's Official Design:** Google designed Firebase API keys to simply route requests to the correct Google Cloud / Firebase project resource. They are **public by design** because the browser must know which Firebase backend to communicate with.
*   **Security Enforcement:** Because the API keys are exposed, Firebase does **not** rely on key secrecy for security. Instead, safety is strictly enforced via:
    1.  **Firestore/Storage Security Rules:** These rules are evaluated server-side by Google’s servers. They inspect the active authentication token and explicitly determine if the user is authorized to read/write specific records. Even if a malicious actor copies your API key, they cannot access database records without satisfying your `firestore.rules` policies.
    2.  **OAuth Authorized Domains:** The Firebase console allows you to restrict authentication redirects and web API usage strictly to domain white-lists (e.g., `localhost`, your specific Cloud Run URL). Unauthorized domains attempting to use the API key will be rejected.

---

### 2. ⚙️ Why Store Public Keys in `.env`?

Even though Firebase keys are technically public client-side, storing them in `.env` is a standard senior engineering practice for several crucial reasons:

*   **Environment Parity (Twelve-Factor App Methodology):** It keeps your codebase clean and uniform across environments. Rather than hard-coding project IDs into component files, you can deploy the exact same compiled package to **Staging**, **QA**, and **Production**, swapped simply by changing the environment configuration.
*   **Preventing Git Secrets Creep:** Hard-coding credentials inside code files frequently triggers security scanners and pollutes version histories. Keeping them in `.env` avoids accidental repo-wide leaks.
*   **Sandbox Fallback Safety:** It allows our Angular codebase to detect whether keys are configured. In our implementation, `firebase-config.ts` performs a boot-time check. If `.env` public keys are absent, it seamlessly engages the **Developer Sandbox Simulator** (using simulated admin credentials) to prevent compile crashes or blank pages during development.

---

### 3. 🛡️ The Hard Boundary: Public Config vs. Server Secrets

We maintain a strict boundary between public and private values:

| Criterion | Client-Side Public configs (`.env` / Global Constants) | Server-Side Secrets (Express / Backend Proxy) |
| :--- | :--- | :--- |
| **Examples** | `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, Analytics IDs | `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, SQL Passwords, SSH Keys |
| **Visibility** | Sent to the web browser; visible in DevTools Network tab. | Resides *only* in secure backend containers; never reaching client machines. |
| **Risk profile** | Low (safe to expose, guarded strictly by Cloud Rules on the backend). | Critical (leaks would allow bad actors to bypass rules or drain finances). |
| **Handling** | Injected during build or mapped as public global constants. | Loaded dynamically within `server.ts` or secure API proxy routes. |

---

## 👨‍💻 Local Developer Sandbox Authentication

If you are developing this application locally or in a sandbox where live Firebase credentials are not provisioned, the system initiates an **Isolated Sandboxed Auth Mode**:

*   **Simulator Account:** `admin@school.edu`
*   **Simulator Password:** `admin123`
*   **Credentials Autofill:** Use the built-in "Autofill" feature on the workspace gateway card to automatically complete validation trials.
