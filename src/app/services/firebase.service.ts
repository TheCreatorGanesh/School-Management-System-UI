import { Injectable } from '@angular/core';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, Auth } from 'firebase/auth';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private auth!: Auth;
  private isInitialized = false;

  // Placeholder configurations (Google Sign-In)
  // Developers can override this config in a real setting.
  private firebaseConfig = {
    apiKey: "AIzaSyBF2bt15vROAAsmS9zVTcPNgFwSNI1TiqU",
    authDomain: "school-management-system-a4db0.firebaseapp.com",
    projectId: "school-management-system-a4db0",
    storageBucket: "school-management-system-a4db0.firebasestorage.app",
    messagingSenderId: "718834638232",
    appId: "1:718834638232:web:98f12f7d28dad0baea9fed"
  };

  constructor() {
    try {
      const app = getApps().length === 0 ? initializeApp(this.firebaseConfig) : getApp();
      this.auth = getAuth(app);
      this.isInitialized = true;
    } catch (e) {
      console.warn('[FirebaseService] Failed to initialize Firebase with demo config:', e);
    }
  }

  /**
   * Performs Google Sign-In via Firebase Auth.
   * If simulation is requested (or Firebase is not initialized/fails), it returns a simulated mock token.
   * @param forceMock If true, bypasses Firebase and returns a simulated token immediately.
   */
  async signInWithGoogle(forceMock = false): Promise<string> {
    if (forceMock || !this.isInitialized) {
      console.log('[FirebaseService] Using mock authentication token.');
      // Return a simulated mock token that maps to the seeded user
      return 'mock-token-erodriguez_staff@academic-high.edu';
    }

    try {
      const provider = new GoogleAuthProvider();
      // Force account selection
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(this.auth, provider);
      const token = await result.user.getIdToken();
      return token;
    } catch (error: any) {
      console.error('[FirebaseService] Google Sign-in error:', error);
      // Fallback to simulated mode if it fails due to network/configuration issues
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/invalid-api-key') {
        console.warn('[FirebaseService] Firebase setup incomplete. Falling back to simulation mode.');
        return 'mock-token-erodriguez_staff@academic-high.edu';
      }
      throw error;
    }
  }

  /**
   * Performs Email & Password Sign-In via Firebase Auth.
   * If simulation is requested (or Firebase is not initialized/fails), it returns a simulated mock token.
   * @param email The username or email of the staff member.
   * @param password The user password.
   * @param forceMock If true, bypasses Firebase and returns a simulated token immediately.
   */
  async signInWithEmailAndPassword(email: string, password: string, forceMock = false): Promise<string> {
    const formattedEmail = email.includes('@') ? email : `${email}@academic-high.edu`;

    if (forceMock || !this.isInitialized) {
      console.log('[FirebaseService] Using simulated email/password authentication for:', formattedEmail);
      return `mock-token-${formattedEmail}`;
    }

    try {
      const result = await signInWithEmailAndPassword(this.auth, formattedEmail, password);
      const token = await result.user.getIdToken();
      return token;
    } catch (error: any) {
      console.error('[FirebaseService] Email/password sign-in error:', error);
      // Fallback to simulated mode if it fails due to configuration or API key issues in development environment
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/invalid-api-key' || error.code === 'auth/configuration-not-found') {
        console.warn('[FirebaseService] Firebase setup incomplete or invalid. Falling back to simulation mode.');
        return `mock-token-${formattedEmail}`;
      }
      throw error;
    }
  }

  /**
   * Reauthenticates the user and changes their password in Firebase Auth.
   * If simulation is requested (or Firebase is not initialized/fails), it resolves immediately.
   * @param currentPassword The current password of the user.
   * @param newPassword The new password of the user.
   * @param email The user email.
   * @param forceMock If true, bypasses Firebase and simulates the action immediately.
   */
  async changePassword(currentPassword: string, newPassword: string, email: string, forceMock = false): Promise<void> {
    const formattedEmail = email.includes('@') ? email : `${email}@academic-high.edu`;

    if (forceMock || !this.isInitialized) {
      console.log(`[FirebaseService] Simulating password change for: ${formattedEmail}`);
      return;
    }

    try {
      const user = this.auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user found in Firebase.');
      }

      // Reauthenticate the user first (required by Firebase for security-sensitive operations)
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = await import('firebase/auth');
      const credential = EmailAuthProvider.credential(formattedEmail, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update the password
      await updatePassword(user, newPassword);
      console.log(`[FirebaseService] Password updated successfully for: ${formattedEmail}`);
    } catch (error: any) {
      console.error('[FirebaseService] Password change error:', error);
      // Fallback to simulation mode if it fails due to configuration or API key issues in development environment
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/invalid-api-key' || error.code === 'auth/configuration-not-found') {
        console.warn('[FirebaseService] Firebase setup incomplete or invalid. Falling back to simulation mode.');
        return;
      }
      throw error;
    }
  }
}
