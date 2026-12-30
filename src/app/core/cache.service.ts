import { Injectable } from '@angular/core';
import { HttpResponse } from '@angular/common/http';

interface CacheEntry {
  at: string;
  body: unknown;
}

const PREFIX = 'ro_cache:';
const MAX_BODY_CHARS = 250_000;

/**
 * Lightweight offline cache for successful GET API responses (per user, never shared
 * between accounts). Used by the HTTP interceptor to keep cached content on screen
 * when the network drops; cleared on logout / when another account signs in.
 */
@Injectable({ providedIn: 'root' })
export class CacheService {
  private scope(token: string | null): string {
    if (!token) return 'public';
    try {
      const part = token.split('.')[1] || '';
      const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
      return payload && payload.sub ? String(payload.sub) : 'user';
    } catch {
      return 'user';
    }
  }

  private key(url: string, token: string | null): string {
    return `${PREFIX}${this.scope(token)}:${url}`;
  }

  write(url: string, token: string | null, body: unknown): void {
    try {
      const serialized = JSON.stringify(body);
      if (!serialized || serialized.length > MAX_BODY_CHARS) return;
      localStorage.setItem(this.key(url, token), JSON.stringify({ at: new Date().toISOString(), body }));
    } catch {
      /* storage unavailable or full */
    }
  }

  read(url: string, token: string | null): { response: HttpResponse<unknown>; at: Date } | null {
    try {
      const raw = localStorage.getItem(this.key(url, token));
      if (!raw) return null;
      const entry = JSON.parse(raw) as CacheEntry;
      if (!entry || typeof entry !== 'object' || !('body' in entry)) return null;
      return {
        at: new Date(entry.at),
        response: new HttpResponse({ body: entry.body, status: 200, statusText: 'OK (cached)' }),
      };
    } catch {
      return null;
    }
  }

  clearAll(): void {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(PREFIX)) localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
  }
}
