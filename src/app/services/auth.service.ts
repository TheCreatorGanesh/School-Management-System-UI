import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private smsKey = 'sms_token';
  private legacyKey = 'authToken';
  private userKey = 'authUser';

  login(token: string) {
    localStorage.setItem(this.smsKey, token);
    localStorage.setItem(this.legacyKey, token);
  }

  logout() {
    const token = this.getToken();
    if (token) {
      this.http
        .post('/api/v1/auth/logout', {})
        .pipe(catchError(() => of(null)))
        .subscribe();
    }
    localStorage.removeItem(this.smsKey);
    localStorage.removeItem(this.legacyKey);
    localStorage.removeItem(this.userKey);
  }

  isLoggedIn(): boolean {
    return !!(localStorage.getItem(this.smsKey) || localStorage.getItem(this.legacyKey));
  }

  getToken(): string | null {
    return localStorage.getItem(this.smsKey) || localStorage.getItem(this.legacyKey);
  }
}
