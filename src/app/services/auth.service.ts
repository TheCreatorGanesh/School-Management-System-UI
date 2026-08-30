import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { SidebarService } from './sidebar.service';

export interface JwtPayload {
  exp?: number;
  nbf?: number;
  iat?: number;
  sub?: string;
  email?: string;
  role?: string;
  name?: string;
  [key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private sidebarService = inject(SidebarService);
  private smsKey = 'sms_token';
  private legacyKey = 'authToken';
  private userKey = 'authUser';

  login(token: string) {
    this.sidebarService.reset();
    localStorage.setItem(this.smsKey, token);
    localStorage.setItem(this.legacyKey, token);
  }

  logout() {
    this.sidebarService.reset();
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

  decodeToken(): JwtPayload | null {
    const rawToken = this.getToken();
    if (!rawToken || typeof rawToken !== 'string') {
      return null;
    }
    const parts = rawToken.split('.');
    if (parts.length !== 3) {
      return null;
    }
    try {
      let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4) {
        base64 += '=';
      }
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }

  isTokenExpired(): boolean {
    const rawToken = this.getToken();
    if (!rawToken) {
      return true;
    }
    const payload = this.decodeToken();
    if (!payload || typeof payload.exp !== 'number') {
      return true;
    }
    return payload.exp * 1000 <= Date.now();
  }

  isTokenValid(): boolean {
    return !this.isTokenExpired();
  }

  isLoggedIn(): boolean {
    return this.isTokenValid();
  }

  getToken(): string | null {
    return localStorage.getItem(this.smsKey) || localStorage.getItem(this.legacyKey);
  }
}
