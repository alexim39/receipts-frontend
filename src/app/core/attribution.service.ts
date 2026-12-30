import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { API_BASE } from './config';

/** Optional referral metadata sent with POST /auth/register (see backend utils/acquisition.js). */
export interface SignupAttribution {
  /** `?ref=` value: a receipt public slug (from the public-view footer) or a campaign/partner code. */
  ref?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  /** First page the visitor landed on (path only). */
  landingPath?: string;
  /** Hostname of the external site that referred the visit, when the browser sends one. */
  externalReferrer?: string;
}

interface StoredAttribution {
  ref: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingPath: string;
  externalReferrer: string;
  capturedAt: string;
}

const STORAGE_KEY = 'ro_attribution';
/** Random anonymous visitor id used only to dedupe repeat visit counts. */
const VISITOR_KEY = 'ro_vid';
const VISITOR_RE = /^[A-Za-z0-9_-]{8,64}$/;
/** Existing session marker (see AuthService) — signed-in users are not counted as acquisition visits. */
const TOKEN_KEY = 'ro_tokens';
/** First-touch attribution window. */
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const REF_CLEAN = /[^A-Za-z0-9._-]/g;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Same alphabet/length rule as the backend: letters, digits, dot, underscore, hyphen; max 64. */
function sanitizeRef(value: string | null): string {
  return String(value || '').trim().replace(REF_CLEAN, '').slice(0, 64);
}

function cleanToken(value: string | null): string {
  return String(value || '').replace(CONTROL_CHARS, ' ').trim().slice(0, 80).toLowerCase();
}

function cleanPath(value: string): string {
  const raw = String(value || '').split(/[?#]/)[0];
  if (!raw) return '/';
  return (raw.startsWith('/') ? raw : `/${raw}`).slice(0, 200);
}

/**
 * Captures how a visitor found Receipts.online so signups can be attributed to the right
 * receipt link, campaign code or external source.
 *
 * First touch wins for 30 days (stored in localStorage so it survives landing → /auth
 * navigation and OTP verification). Captured from:
 *   - `?ref=` (receipt public slug from the public-view referral footer, or a campaign code)
 *   - `utm_source`, `utm_medium`, `utm_campaign`
 *   - `document.referrer` hostname (when the visit comes from another site)
 */
@Injectable({ providedIn: 'root' })
export class AttributionService {
  private router = inject(Router);
  private initialized = false;
  /** Fallback when localStorage is unavailable. */
  private memory: StoredAttribution | null = null;
  private memoryVisitorId = '';

  /** Called once at app start (provideAppInitializer): capture the landing URL, then watch navigations. */
  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    if (typeof window === 'undefined') return;
    this.captureFrom(window.location.search, window.location.pathname || '/');
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((event) => {
      const clean = (event.urlAfterRedirects || '/').split('#')[0];
      const [path, query = ''] = clean.split('?');
      this.captureFrom(query ? `?${query}` : '', path || '/');
    });
  }

  /** Attribution to attach to the registration request, or null when nothing was captured. */
  payload(): SignupAttribution | null {
    const stored = this.read();
    if (!stored || this.isExpired(stored)) return null;
    return this.payloadFrom(stored);
  }

  private payloadFrom(stored: StoredAttribution): SignupAttribution | null {
    if (!stored.ref && !stored.utmSource && !stored.utmMedium && !stored.utmCampaign && !stored.externalReferrer) return null;
    return {
      ref: stored.ref || undefined,
      utmSource: stored.utmSource || undefined,
      utmMedium: stored.utmMedium || undefined,
      utmCampaign: stored.utmCampaign || undefined,
      landingPath: stored.landingPath || undefined,
      externalReferrer: stored.externalReferrer || undefined,
    };
  }

  private captureFrom(search: string, path: string): void {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const existing = this.read();
    const fresh = existing && !this.isExpired(existing) ? existing : null;
    if (existing && !fresh) this.clear();

    const ref = sanitizeRef(params.get('ref'));
    const utmSource = cleanToken(params.get('utm_source'));
    const utmMedium = cleanToken(params.get('utm_medium'));
    const utmCampaign = cleanToken(params.get('utm_campaign'));
    const hasCampaignParams = !!(ref || utmSource || utmMedium || utmCampaign);

    // First touch wins: once we have a ref/UTM, later visits never overwrite it.
    if (fresh && (fresh.ref || fresh.utmSource || fresh.utmMedium || fresh.utmCampaign)) return;

    const external = this.externalReferrer();
    if (!hasCampaignParams && !external) return;
    // Don't let a later plain navigation replace an already captured external referrer.
    if (!hasCampaignParams && fresh && fresh.externalReferrer) return;

    const next: StoredAttribution = {
      ref: ref || fresh?.ref || '',
      utmSource: utmSource || fresh?.utmSource || '',
      utmMedium: utmMedium || fresh?.utmMedium || '',
      utmCampaign: utmCampaign || fresh?.utmCampaign || '',
      landingPath: fresh?.landingPath || cleanPath(path),
      externalReferrer: external || fresh?.externalReferrer || '',
      capturedAt: fresh?.capturedAt || new Date().toISOString(),
    };
    this.write(next);
    // A new first-touch attribution was captured → count one anonymous visit (backend dedupes
    // per visitor × source × WAT day, so reloads and SPA navigations never inflate the count).
    this.recordVisit(next);
  }

  /** Fire-and-forget POST /api/v1/public/visits — analytics must never affect the page. */
  private recordVisit(stored: StoredAttribution): void {
    if (typeof fetch !== 'function' || !this.trackingAllowed()) return;
    // Opening a customer receipt (/v/:slug) from another site is not an acquisition landing;
    // only count it once a ?ref=/UTM touch is present (e.g. the referral footer's /?ref=<slug>).
    const hasCampaignTouch = !!(stored.ref || stored.utmSource || stored.utmMedium || stored.utmCampaign);
    if (!hasCampaignTouch && stored.landingPath.startsWith('/v/')) return;
    const attribution = this.payloadFrom(stored);
    if (!attribution) return;
    try {
      void fetch(`${API_BASE}/public/visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: this.visitorId(), attribution }),
        keepalive: true,
        credentials: 'omit',
      }).catch(() => {});
    } catch {
      /* best-effort */
    }
  }

  /** Signed-in users cannot convert (skip), and respect Do Not Track. */
  private trackingAllowed(): boolean {
    try {
      if (localStorage.getItem(TOKEN_KEY)) return false;
    } catch {
      /* storage unavailable — continue */
    }
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { doNotTrack?: string | null }) : null;
    return nav?.doNotTrack !== '1';
  }

  /** Random anonymous id kept in localStorage; only used by the backend to dedupe repeat visits. */
  private visitorId(): string {
    try {
      const existing = localStorage.getItem(VISITOR_KEY);
      if (existing && VISITOR_RE.test(existing)) return existing;
      const created = this.newVisitorId();
      localStorage.setItem(VISITOR_KEY, created);
      return created;
    } catch {
      if (!this.memoryVisitorId) this.memoryVisitorId = this.newVisitorId();
      return this.memoryVisitorId;
    }
  }

  private newVisitorId(): string {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    } catch {
      /* fall through to a timestamp/random id */
    }
    return `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  private isExpired(stored: StoredAttribution): boolean {
    const captured = Date.parse(stored.capturedAt);
    return !Number.isFinite(captured) || Date.now() - captured >= TTL_MS;
  }

  private externalReferrer(): string {
    try {
      const raw = document.referrer;
      if (!raw) return '';
      const referrer = new URL(raw);
      const host = referrer.hostname.toLowerCase();
      if (!host || host === window.location.hostname.toLowerCase()) return '';
      return host.replace(/^www\./, '').slice(0, 200);
    } catch {
      return '';
    }
  }

  private read(): StoredAttribution | null {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      return this.memory;
    }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredAttribution> | null;
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        ref: str(parsed.ref),
        utmSource: str(parsed.utmSource),
        utmMedium: str(parsed.utmMedium),
        utmCampaign: str(parsed.utmCampaign),
        landingPath: str(parsed.landingPath),
        externalReferrer: str(parsed.externalReferrer),
        capturedAt: str(parsed.capturedAt),
      };
    } catch {
      return null;
    }
  }

  private write(next: StoredAttribution): void {
    this.memory = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — memory fallback keeps attribution for this session */
    }
  }

  private clear(): void {
    this.memory = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
}
