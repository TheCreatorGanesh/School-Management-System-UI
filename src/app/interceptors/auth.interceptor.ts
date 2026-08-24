import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('sms_token') || localStorage.getItem('authToken');
    const masked = token ? `${token.slice(0, 8)}...(${token.length})` : 'no-token';
    console.debug('[AuthInterceptor] outgoing', req.method, req.url, masked);

    const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next.handle(authReq).pipe(
      tap((event) => {
        // successful responses will flow here; keep light logging
        console.debug('[AuthInterceptor] response event for', req.url);
      }),
      catchError((err) => {
        console.debug('[AuthInterceptor] error for', req.url, err && err.status);
        if (err && err.status === 401) {
          localStorage.removeItem('sms_token');
          localStorage.removeItem('authToken');
          this.router.navigate(['/login'], {
            queryParams: { returnUrl: window.location.pathname },
          });
        }
        return throwError(() => err);
      }),
    );
  }
}
