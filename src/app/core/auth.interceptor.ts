import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const AUTH_CALLS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/verify-otp',
  '/auth/otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/resend-otp',
  '/auth/verify-reset-otp',
  '/auth/logout',
];

function isAuthCall(url: string): boolean {
  return AUTH_CALLS.some((path) => url.includes(path));
}

function isAppRoute(url: string): boolean {
  const clean = url.split('?')[0];
  return ['/dashboard', '/invoices', '/settings', '/upgrade'].some((p) => clean === p || clean.startsWith(p + '/'));
}

/**
 * Attaches the Bearer access token and transparently refreshes an expired
 * session (TOKEN_EXPIRED) with a single-flight refresh shared by all requests.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isApi = req.url.startsWith('/api/');
  const authCall = isAuthCall(req.url);
  const token = auth.accessToken;
  const authedReq = isApi && token && !authCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authedReq).pipe(
    catchError((err: unknown) => {
      const httpErr = err as HttpErrorResponse;
      const code = httpErr?.error?.error?.code;
      if (isApi && !authCall && httpErr.status === 401 && code === 'TOKEN_EXPIRED') {
        return auth.refreshTokens().pipe(
          switchMap((tokens) => next(req.clone({ setHeaders: { Authorization: `Bearer ${tokens.accessToken}` } }))),
          catchError((refreshErr) => {
            auth.clearSession();
            if (isAppRoute(router.url)) {
              router.navigate(['/auth'], { queryParams: { returnUrl: router.url, mode: 'login' } });
            }
            return throwError(() => refreshErr);
          })
        );
      }
      // Stale/invalid session (e.g. token signed before a JWT secret change, or a deleted user):
      // don't leave the page stuck on a 401 — clear the session and send the user to login,
      // returning them to the same page afterwards.
      if (isApi && !authCall && httpErr.status === 401 && code === 'UNAUTHORIZED' && token) {
        auth.clearSession();
        if (isAppRoute(router.url)) {
          router.navigate(['/auth'], { queryParams: { returnUrl: router.url, mode: 'login' } });
        }
      }
      return throwError(() => err);
    })
  );
};
