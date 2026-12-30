import { Injectable, computed, signal } from '@angular/core';
import { API_BASE } from './config';

// A single request crossing this threshold is not enough — two slow responses in a row
// (or the browser reporting Data Saver / 2G) mark the connection as slow.
const SLOW_MS = 6000;

export type ConnectionState = 'online' | 'slow' | 'offline';

/**
 * Tracks real connectivity (navigator events + health ping + measured request latency)
 * so pages can show accurate offline / slow-network states and cached-content notices.
 */
@Injectable({ providedIn: 'root' })
export class NetworkService {
  private _online = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  private _slow = signal(false);
  private _usingCacheAt = signal<Date | null>(null);
  private _lastLatency = signal<number | null>(null);
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private slowStreak = 0;

  readonly online = this._online.asReadonly();
  readonly offline = computed(() => !this._online());
  readonly slow = this._slow.asReadonly();
  readonly usingCacheAt = this._usingCacheAt.asReadonly();
  readonly lastLatency = this._lastLatency.asReadonly();
  readonly connection = computed<ConnectionState>(() => (!this._online() ? 'offline' : this._slow() ? 'slow' : 'online'));

  /** True when the browser advertises Data Saver or a very slow connection. */
  readonly saveData = (() => {
    try {
      const conn = (navigator as any)?.connection;
      return !!conn?.saveData || /^(slow-2g|2g)$/.test(conn?.effectiveType || '');
    } catch {
      return false;
    }
  })();

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => {
      this._online.set(true);
      this.ping();
    });
    window.addEventListener('offline', () => this._online.set(false));
    try {
      const conn = (navigator as any)?.connection;
      if (this.saveData || /^(slow-2g|2g)$/.test(conn?.effectiveType || '')) this._slow.set(true);
    } catch {
      /* ignore */
    }
    // While offline, quietly check whether the network came back.
    this.pingTimer = setInterval(() => {
      if (!this._online()) this.ping();
    }, 15000);
  }

  /** Called by the HTTP interceptor after a real network response. */
  markOnline(): void {
    if (!this._online()) this._online.set(true);
  }

  markOffline(): void {
    if (this._online()) this._online.set(false);
  }

  markLatency(ms: number): void {
    this._lastLatency.set(ms);
    if (ms >= SLOW_MS) {
      this.slowStreak += 1;
      if (this.slowStreak >= 2) this._slow.set(true);
    } else if (ms < 2500) {
      this.slowStreak = 0;
      if (this._slow() && !this.saveData) this._slow.set(false);
    }
  }

  markUsingCache(at: Date): void {
    this._usingCacheAt.set(at);
  }

  clearCacheMark(): void {
    if (this._usingCacheAt()) this._usingCacheAt.set(null);
  }

  get isUsingCache(): boolean {
    return !!this._usingCacheAt();
  }

  /** Lightweight reachability check used while offline. */
  async ping(): Promise<void> {
    try {
      const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' });
      if (res.ok) this._online.set(true);
    } catch {
      /* still offline */
    }
  }
}
