import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private smsKey = 'sms_token';
  private legacyKey = 'authToken';

  login(token: string) {
    localStorage.setItem(this.smsKey, token);
    localStorage.setItem(this.legacyKey, token);
  }

  logout() {
    localStorage.removeItem(this.smsKey);
    localStorage.removeItem(this.legacyKey);
  }

  isLoggedIn(): boolean {
    return !!(localStorage.getItem(this.smsKey) || localStorage.getItem(this.legacyKey));
  }

  getToken(): string | null {
    return localStorage.getItem(this.smsKey) || localStorage.getItem(this.legacyKey);
  }
}
