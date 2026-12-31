import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, throwError, timeout, timer } from 'rxjs';
import { AuthService } from './auth.service';
import { CacheService } from './cache.service';
import { NetworkService } from './network.service';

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
  return ['/dashboard', '/receipts', '/invoices', '/settings', '/upgrade', '/staff', '/change-password'].some(
    (p) => clean === p || clean.startsWith(p + '/')
  );
}

function toHttpError(err: unknown): HttpErrorResponse {
  if (err instanceof HttpErrorResponse) return err;
  const name = (err as any)?.name;
  if (name === 'TimeoutError') {
    return new HttpErrorResponse({
      status: 0,
      statusText: 'Timeout',
      error: { error: { code: 'TIMEOUT', message: 'The server took too long to respond. Please try again.' } },
    });
  }
  return new HttpErrorResponse({
    status: 0,
    statusText: 'Network error',
    error: { error: { code: 'NETWORK_ERROR', message: 'Check your internet connection and try again.' } },
  });
}

function isTransient(err: HttpErrorResponse): boolean {
  return err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
}

function bearerToken(req: HttpRequest<unknown>): string | null {
  const header = req.headers.get('Authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

const IDEMPOTENCY_WINDOW_MS = 120000;
const idempotencyKeys = new Map<string, { key: string; at: number }>();
const IDEMPOTENCY_SKIP_URL_PARTS = [
  '/auth/',
  '/business/media',
  '/pdf',
  '/email',
  '/invoices/drafts',
  '/team/',
  '/public/visits',
  '/public/app-events',
];

function newIdempotencyKey(): string {
  try {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  } catch {
    /* ignore */
  }
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Stable Idempotency-Key per identical write inside a short window so a double-tap or a
 * network retry of the same action replays the first result instead of charging/creating twice.
 */
function idempotencyKeyFor(req: HttpRequest<unknown>): string | null {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return null;
  if (IDEMPOTENCY_SKIP_URL_PARTS.some((part) => req.url.includes(part))) return null;
  if (req.headers.has('Idempotency-Key')) return null;
  let bodyKey = '';
  try {
    bodyKey = JSON.stringify(req.body ?? null);
  } catch {
    bodyKey = '';
  }
  const cacheKey = `${req.method} ${req.url.split('?')[0]} ${bodyKey}`;
  const now = Date.now();
  if (idempotencyKeys.size > 200) {
    for (const [k, v] of idempotencyKeys) {
      if (now - v.at > IDEMPOTENCY_WINDOW_MS) idempotencyKeys.delete(k);
    }
  }
  const hit = idempotencyKeys.get(cacheKey);
  if (hit && now - hit.at <= IDEMPOTENCY_WINDOW_MS) {
    hit.at = now;
    return hit.key;
  }
  const key = newIdempotencyKey();
  idempotencyKeys.set(cacheKey, { key, at: now });
  return key;
}

/**
 * HTTP pipeline for the whole app:
 *  - attaches the Bearer access token
 *  - silently refreshes an expired access token (single-flight) and retries the request
 *  - graceful session expiry: flushes unsaved work, keeps drafts/cache, redirects to login
 *  - request timeouts, one retry for transient GET failures, real latency tracking
 *  - offline fallback: keeps cached GET content on screen when the network drops
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const network = inject(NetworkService);
  const cache = inject(CacheService);

  const isApi = req.url.startsWith('/api/');
  if (!isApi) return next(req);

  const authCall = isAuthCall(req.url);
  const isGet = req.method === 'GET';
  const cacheable =
    isGet &&
    !authCall &&
    !req.url.includes('/users/me/export') &&
    !req.url.includes('/public/pricing') &&
    !req.url.includes('/business/media') &&
    !req.url.includes('/health');
  const timeoutMs = req.url.includes('/business/media') ? 60000 : 25000;

  const token = auth.accessToken;
  const authedReq = token && !authCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  const writeKey = idempotencyKeyFor(authedReq);
  const preparedReq = writeKey ? authedReq.clone({ setHeaders: { 'Idempotency-Key': writeKey } }) : authedReq;

  const goToLogin = (): void => {
    if (isAppRoute(router.url)) {
      router.navigate(['/auth'], { queryParams: { returnUrl: router.url, mode: 'login' } });
    }
  };

  const run = (request: HttpRequest<unknown>, attempt: number): Observable<HttpEvent<unknown>> => {
    const startedAt = Date.now();
    return next(request).pipe(
      timeout({ each: timeoutMs }),
      map((event) => {
        if (event instanceof HttpResponse) {
          network.markOnline();
          network.markLatency(Date.now() - startedAt);
          if (cacheable) {
            cache.write(request.url, bearerToken(request), event.body);
            network.clearCacheMark();
          }
        }
        return event;
      }),
      catchError((rawErr: unknown) => {
        const err = toHttpError(rawErr);
        const code = err.error?.error?.code;

        // 1) Expired access token → single-flight refresh, then retry the request once.
        if (!authCall && err.status === 401 && code === 'TOKEN_EXPIRED') {
          return auth.refreshTokens().pipe(
            switchMap((tokens) => run(request.clone({ setHeaders: { Authorization: `Bearer ${tokens.accessToken}` } }), attempt)),
            catchError((refreshErr) => {
              auth.expireSession();
              goToLogin();
              return throwError(() => refreshErr);
            })
          );
        }

        // 2) Stale/invalid session (token signed before a secret change, deleted user, revoked):
        //    save work, keep drafts, then send the user to login with a return path.
        if (!authCall && err.status === 401 && code === 'UNAUTHORIZED' && bearerToken(request)) {
          auth.expireSession();
          goToLogin();
        }

        // 2b) Staff account: force the change-password screen, or sign out if the business's team
        //     access ended / the owner disabled the account.
        if (!authCall && code === 'PASSWORD_CHANGE_REQUIRED' && bearerToken(request)) {
          if (router.url.split('?')[0] !== '/change-password') {
            router.navigate(['/change-password']);
          }
        }
        if (!authCall && (code === 'TEAM_INACTIVE' || code === 'STAFF_DISABLED') && bearerToken(request)) {
          auth.clearLocal();
          if (isAppRoute(router.url)) {
            router.navigate(['/auth'], { queryParams: { mode: 'login' } });
          }
        }

        // 3) Transient failure on a GET → retry once after a short pause (never retry writes).
        const offlineNow = typeof navigator !== 'undefined' && !navigator.onLine;
        if (isGet && attempt === 0 && !offlineNow && isTransient(err)) {
          return timer(700).pipe(switchMap(() => run(request, 1)));
        }

        // 4) Network failure / timeout on a cacheable GET → keep cached content on screen.
        if (cacheable && err.status === 0) {
          const cached = cache.read(request.url, bearerToken(request));
          if (cached) {
            network.markUsingCache(cached.at);
            return of(cached.response);
          }
          network.markOffline();
        } else if (err.status === 0) {
          network.markOffline();
        }

        return throwError(() => err);
      })
    );
  };

  // Offline fast path: serve cached GET content immediately without waiting for a timeout.
  if (cacheable && typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = cache.read(authedReq.url, token);
    if (cached) {
      network.markUsingCache(cached.at);
      return of(cached.response);
    }
  }

  return run(preparedReq, 0);
};
