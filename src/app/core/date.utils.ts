const WAT_OFFSET_MS = 60 * 60 * 1000;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Today's date in Africa/Lagos as YYYY-MM-DD. */
export function todayWAT(): string {
  const d = new Date(Date.now() + WAT_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Human label for the trial countdown. `daysLeft` is whole WAT calendar days from the API:
 * 14 on sign-up day, 13 the next day, 0 on the final day while the trial is still active.
 */
export function trialDaysText(daysLeft: number): string {
  if (!Number.isFinite(daysLeft) || daysLeft <= 0) return 'Ends today';
  return `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`;
}

/** Format YYYY-MM-DD for display, e.g. "29 Dec 2026" (timezone-safe). */
export function formatDateReadable(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  // Accept both plain dates ('2026-12-30') and full ISO timestamps ('2026-12-30T10:15:00.000Z').
  const text = String(dateStr);
  const dt = text.includes('T') ? new Date(text) : new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  try {
    return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(dt);
  } catch {
    return dateStr;
  }
}

/** Format a Date/ISO string for display, e.g. "29 Dec 2026, 14:05". */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(dt);
  } catch {
    return dt.toISOString();
  }
}

/**
 * Format a signature timestamp for the receipt caption in Africa/Lagos:
 * e.g. "on 30 Dec 2026, 10:45 WAT". Returns '' when missing/invalid.
 */
export function formatSignedAt(value: string | Date | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    const formatted = new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Africa/Lagos',
    }).format(dt);
    return `on ${formatted} WAT`;
  } catch {
    return `on ${dt.toISOString().slice(0, 16).replace('T', ' ')} WAT`;
  }
}

export function monthLabel(month: string | null | undefined): string {
  if (!month) return '';
  const dt = new Date(`${month}-01T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return month;
  try {
    return new Intl.DateTimeFormat('en-NG', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt);
  } catch {
    return month;
  }
}
