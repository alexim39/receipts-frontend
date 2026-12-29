import { Injectable } from '@angular/core';

export interface LocalDraft {
  draftKey: string;
  data: any;
  updatedAt: string;
}

const PREFIX = 'ro_draft_';
const PREFILL_KEY = 'ro_prefill';
const ACTIVE_NEW_KEY = 'ro_new_draft_key';

@Injectable({ providedIn: 'root' })
export class DraftService {
  readLocal(draftKey: string): LocalDraft | null {
    try {
      const raw = localStorage.getItem(PREFIX + draftKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
      return parsed as LocalDraft;
    } catch {
      return null;
    }
  }

  writeLocal(draftKey: string, data: any): LocalDraft | null {
    try {
      const draft: LocalDraft = { draftKey, data, updatedAt: new Date().toISOString() };
      localStorage.setItem(PREFIX + draftKey, JSON.stringify(draft));
      return draft;
    } catch {
      return null;
    }
  }

  clearLocal(draftKey: string): void {
    try {
      localStorage.removeItem(PREFIX + draftKey);
    } catch {
      /* ignore */
    }
  }

  newKey(): string {
    try {
      if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
    } catch {
      /* ignore */
    }
    return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  /** Remember which draftKey belongs to the in-progress "new invoice" draft. */
  getActiveNewKey(): string | null {
    try {
      return localStorage.getItem(ACTIVE_NEW_KEY);
    } catch {
      return null;
    }
  }

  setActiveNewKey(key: string): void {
    try {
      localStorage.setItem(ACTIVE_NEW_KEY, key);
    } catch {
      /* ignore */
    }
  }

  clearActiveNewKey(): void {
    try {
      localStorage.removeItem(ACTIVE_NEW_KEY);
    } catch {
      /* ignore */
    }
  }

  /** Duplicate flow: stash invoice prefill for the editor to pick up. */
  setPrefill(data: any): void {
    try {
      sessionStorage.setItem(PREFILL_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }

  takePrefill(): any | null {
    try {
      const raw = sessionStorage.getItem(PREFILL_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(PREFILL_KEY);
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
}
