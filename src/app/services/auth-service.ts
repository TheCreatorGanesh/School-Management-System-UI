import { Injectable, signal, computed } from '@angular/core';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { auth, hasValidFirebaseConfig } from '../constants/firebase-config';

export interface AppUser {
  uid: string;
  email: string;
  displayName?: string;
  isSimulated?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Signals for secure zoneless reactive auth state
  currentUser = signal<AppUser | null>(null);
  isLoading = signal<boolean>(true);
  isFirebaseActive = signal<boolean>(hasValidFirebaseConfig);

  // Authenticated computed helper
  isAuthenticated = computed(() => this.currentUser() !== null);

  // Core Audit Logs for Security Review
  securityLogs = signal<{ timestamp: string; event: string; severity: 'INFO' | 'WARNING' | 'CRITICAL'; message: string }[]>([]);

  constructor() {
    this.logSecurity('INFO', 'AuthService Initialized', 'State management starting.');

    if (hasValidFirebaseConfig) {
      this.logSecurity('INFO', 'Firebase Detected', 'Initializing connection listener to Firebase Gateway.');
      onAuthStateChanged(auth, (user: User | null) => {
        if (user) {
          this.currentUser.set({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Authorized Admin',
            isSimulated: false
          });
          this.logSecurity('INFO', 'User Authenticated', `Firebase login detected for uid: ${user.uid}`);
        } else {
          this.currentUser.set(null);
          this.logSecurity('INFO', 'User Signed Out', 'Auth state changed to unauthenticated.');
        }
        this.isLoading.set(false);
      });
    } else {
      this.logSecurity('WARNING', 'Firebase Config Missing', 'No active Firebase API credentials detected. Initializing local Developer Sandbox Auth simulation.');
      
      // Load simulated user from secure sessionStorage if exists to persist refresh
      if (typeof sessionStorage !== 'undefined') {
        const cached = sessionStorage.getItem('app_sim_user');
        if (cached) {
          try {
            this.currentUser.set(JSON.parse(cached));
            this.logSecurity('INFO', 'Session Restored', 'Simulated admin session restored from browser store.');
          } catch {
            sessionStorage.removeItem('app_sim_user');
          }
        }
      }
      this.isLoading.set(false);
    }
  }

  // Record an audit-transparent log
  private logSecurity(severity: 'INFO' | 'WARNING' | 'CRITICAL', event: string, message: string) {
    const timestamp = new Date().toISOString();
    this.securityLogs.update(logs => [{ timestamp, event, severity, message }, ...logs].slice(0, 50));
  }

  // 1. SIGN IN
  async login(email: string, password: string): Promise<void> {
    // Audit log
    this.logSecurity('INFO', 'Login Attempt', `Initiating authentication workflow for ${email}`);
    
    // Core sanitization checks
    const sanitizedEmail = email.trim();
    if (!sanitizedEmail || !password) {
      this.logSecurity('WARNING', 'Login Failed', 'Attempt with null or blank fields rejected.');
      throw new Error('Credential fields cannot be left empty.');
    }

    if (!hasValidFirebaseConfig) {
      // Local security check for sandbox
      if (sanitizedEmail === 'admin@school.edu' && password === 'admin123') {
        const simUser: AppUser = {
          uid: 'sim-admin-101',
          email: sanitizedEmail,
          displayName: 'Director Brody (Simulated)',
          isSimulated: true
        };
        this.currentUser.set(simUser);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('app_sim_user', JSON.stringify(simUser));
        }
        this.logSecurity('INFO', 'Login Success', 'Simulated Administrator session bound.');
        return;
      } else {
        this.logSecurity('WARNING', 'Login Failure', 'Simulated login failed. Invalid sandbox credentials.');
        throw new Error('Authentication rejected: Use sandbox credentials in development mode (admin@school.edu / admin123).');
      }
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, sanitizedEmail, password);
      this.logSecurity('INFO', 'Firebase Auth Success', `Token validated for ${cred.user.email}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSecurity('CRITICAL', 'Firebase Auth Error', `Exception: ${msg}`);
      throw new Error(this.sanitizeFirebaseError(msg));
    }
  }

  // 2. SIGN UP / REGISTER
  async register(email: string, password: string): Promise<void> {
    this.logSecurity('INFO', 'Registration Attempt', `Initiating account registration for ${email}`);
    
    // Strong password complexity check
    const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!pwdRegex.test(password)) {
      this.logSecurity('WARNING', 'Password Rule Violated', 'Registration rejected due to weak password pattern.');
      throw new Error('Security policy requires: minimum 8 characters, at least one uppercase letter, one lowercase letter, and one number.');
    }

    if (!hasValidFirebaseConfig) {
      const simUser: AppUser = {
        uid: 'sim-new-user-' + Math.floor(Math.random() * 1000),
        email: email.trim(),
        displayName: 'Registered Admin (Simulated)',
        isSimulated: true
      };
      this.currentUser.set(simUser);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('app_sim_user', JSON.stringify(simUser));
      }
      this.logSecurity('INFO', 'Registration Success', 'Simulated account created successfully.');
      return;
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      this.logSecurity('INFO', 'Firebase Registrant Success', `User registry allocated for ${cred.user.email}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSecurity('CRITICAL', 'Firebase Registry Error', `Exception: ${msg}`);
      throw new Error(this.sanitizeFirebaseError(msg));
    }
  }

  // 3. LOGOUT
  async logout(): Promise<void> {
    this.logSecurity('INFO', 'Logout Requested', 'Destroying active session context.');
    if (!hasValidFirebaseConfig) {
      this.currentUser.set(null);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('app_sim_user');
      }
      this.logSecurity('INFO', 'Simulated Logout Complete', 'Session storage purged.');
      return;
    }

    try {
      await firebaseSignOut(auth);
      this.logSecurity('INFO', 'Firebase Logout Complete', 'Credentials signed out of device index.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSecurity('CRITICAL', 'Logout Failure', `Exception: ${msg}`);
    }
  }

  // Firebase error user-facing sanitisers
  private sanitizeFirebaseError(raw: string): string {
    if (raw.includes('auth/invalid-credential')) {
      return 'The email or password details did not match.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An administrative user account already exists with this email address.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'The password entered does not satisfy network entropy requirements.';
    }
    if (raw.includes('auth/network-request-failed')) {
      return 'A secure connection to the authentication servers could not be established.';
    }
    return raw;
  }
}
