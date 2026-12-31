import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorInfo {
  status: number;
  code: string;
  message: string;
  /** Safe next step from the backend error envelope (`error.fix`). */
  fix: string;
  /** Seconds to wait before retrying (429 `retry_after` / `Retry-After`). */
  retryAfterSeconds: number | null;
  fields: Record<string, string>;
  meta: Record<string, any>;
}

/**
 * Friendly, standardized description of an error for the <app-error-state> component:
 * what went wrong, whose fault it is, and how to fix it.
 */
export interface ErrorCopy {
  title: string;
  what: string;
  fault: string;
  fix: string;
  canRetry: boolean;
  code: string;
  status: number;
}

export function extractApiError(err: unknown): ApiErrorInfo {
  const info: ApiErrorInfo = {
    status: 0,
    code: 'UNKNOWN',
    message: 'Something went wrong. Please check your internet connection and try again.',
    fix: '',
    retryAfterSeconds: null,
    fields: {},
    meta: {},
  };
  if (err instanceof HttpErrorResponse) {
    info.status = err.status;
    const body = err.error;
    if (body && typeof body === 'object' && body.error && typeof body.error === 'object') {
      info.code = body.error.code || info.code;
      info.message = body.error.message || info.message;
      info.fix = typeof body.error.fix === 'string' ? body.error.fix : '';
      info.fields = body.error.fields || {};
      info.meta = body.error.meta || {};
      const headerRetry = err.headers?.get?.('Retry-After');
      const parsedHeader = headerRetry ? Number(headerRetry) : NaN;
      const rawRetry = body.error.retry_after ?? info.meta?.['retry_after'] ?? (Number.isFinite(parsedHeader) ? parsedHeader : null);
      info.retryAfterSeconds = Number.isFinite(Number(rawRetry)) && Number(rawRetry) > 0 ? Math.ceil(Number(rawRetry)) : null;
    } else if (err.status === 0) {
      info.code = 'NETWORK_ERROR';
      info.message = 'Check your internet connection and try again. Your work is safe on this device.';
    } else if (err.status >= 500) {
      info.message = 'Something went wrong on our side. Please try again.';
    }
  } else if (err instanceof Error && err.message) {
    info.message = err.message;
  }
  return info;
}

export function describeError(errOrInfo: unknown): ErrorCopy {
  // Already a crafted ErrorCopy — pass straight through.
  const maybeCopy = errOrInfo as Partial<ErrorCopy> | null;
  if (maybeCopy && typeof maybeCopy === 'object' && typeof maybeCopy.title === 'string' && typeof maybeCopy.fault === 'string' && typeof maybeCopy.fix === 'string') {
    return {
      title: maybeCopy.title,
      what: maybeCopy.what || '',
      fault: maybeCopy.fault,
      fix: maybeCopy.fix,
      canRetry: maybeCopy.canRetry !== false,
      code: maybeCopy.code || 'CUSTOM',
      status: maybeCopy.status ?? 0,
    };
  }
  const isApiInfo =
    errOrInfo &&
    typeof errOrInfo === 'object' &&
    !(errOrInfo instanceof HttpErrorResponse) &&
    typeof (errOrInfo as any).code === 'string' &&
    typeof (errOrInfo as any).message === 'string';
  const info: ApiErrorInfo = isApiInfo
    ? {
        status: Number((errOrInfo as any).status) || 0,
        code: (errOrInfo as any).code,
        message: (errOrInfo as any).message,
        fix: (errOrInfo as any).fix || '',
        retryAfterSeconds: (errOrInfo as any).retryAfterSeconds ?? (errOrInfo as any).meta?.['retry_after'] ?? null,
        fields: (errOrInfo as any).fields || {},
        meta: (errOrInfo as any).meta || {},
      }
    : extractApiError(errOrInfo);

  const base: ErrorCopy = {
    title: "Something didn't work",
    what: info.message || 'We could not complete that request.',
    fault: 'We could not tell exactly why.',
    fix: info.fix || 'Try again in a moment. If it keeps happening, contact support on WhatsApp.',
    canRetry: true,
    code: info.code,
    status: info.status,
  };

  if (info.status === 0 || info.code === 'NETWORK_ERROR' || info.code === 'TIMEOUT') {
    return {
      ...base,
      title: info.code === 'TIMEOUT' ? 'That took too long' : "You're offline or the network dropped",
      what:
        info.code === 'TIMEOUT'
          ? 'The server took too long to answer, so we stopped waiting.'
          : 'We could not reach Receipts.online from this device.',
      fault: "It's your internet connection (or a network glitch) — not your data.",
      fix: 'Check your Wi-Fi or mobile data, then try again. Anything you typed is saved on this device.',
      canRetry: true,
    };
  }
  if (info.code === 'PLAN_LIMIT_REACHED' || info.status === 402) {
    const resets = info.meta?.['resetsAt'] ? ` or wait until ${info.meta['resetsAt']}` : '';
    return {
      ...base,
      title: "You've used all your free invoices this month",
      what: info.message,
      fault: "This is a Free plan limit — nothing is broken and your data is safe.",
      fix: `Upgrade to Pro for unlimited invoices${resets}, or come back next month. Your existing invoices stay available.`,
      canRetry: false,
    };
  }
  if (info.code === 'TEAM_FEATURE_REQUIRED') {
    return {
      ...base,
      title: 'Team & locations is on Business',
      what: info.message,
      fault: 'Not a fault — team logins and multiple locations are included on the Business plan and unlocked during the 14-day Pro trial.',
      fix: 'Upgrade to Business to add staff and locations. Everything on your current plan keeps working as before.',
      canRetry: false,
    };
  }
  if (info.code === 'PRO_FEATURE' || (info.status === 403 && /pro/i.test(info.message))) {
    const requiredPlan = String(info.meta?.['requiredPlan'] || '').toLowerCase();
    const planName = requiredPlan === 'starter' ? 'Starter' : requiredPlan === 'business' ? 'Business' : 'Pro';
    const includedIn = requiredPlan === 'starter' ? 'the Starter plan and above' : `the ${planName} plan`;
    return {
      ...base,
      title: `This is a ${planName} feature`,
      what: info.message,
      fault: `Not a fault — this feature is included in ${includedIn}.`,
      fix: `Upgrade to ${planName} to use it. Everything on your current plan keeps working as before.`,
      canRetry: false,
    };
  }
  if (info.status === 401 || ['SESSION_EXPIRED', 'TOKEN_EXPIRED', 'UNAUTHORIZED'].includes(info.code)) {
    return {
      ...base,
      title: 'Your session has expired',
      what: 'For your security, we sign you out after a period of inactivity.',
      fault: "Nobody's fault — it's a standard security measure.",
      fix: 'Log in again. We saved your place and your work on this device, so you can continue right where you left off.',
      canRetry: false,
    };
  }
  if (info.code === 'LINK_UNAVAILABLE' || info.status === 410) {
    return {
      ...base,
      title: 'This link is no longer available',
      what: 'The business stopped sharing this link, replaced it with a new one, or deleted the receipt.',
      fault: "Not your fault — the business controls this link.",
      fix: 'Ask the business to send you a fresh link.',
      canRetry: false,
    };
  }
  if (info.status === 404 || info.code === 'NOT_FOUND') {
    return {
      ...base,
      title: 'We could not find that',
      what: info.message,
      fault: 'It may have been deleted, or the link may be incomplete.',
      fix: 'Check the link for typos, go back, or ask the business to resend it.',
      canRetry: false,
    };
  }
  if (
    (info.status === 409 || info.code === 'INVOICE_ALREADY_PAID' || info.code === 'ALREADY_REVERSED' || info.code === 'CONFLICT') &&
    !info.code.startsWith('IDEMPOTENCY_')
  ) {
    return {
      ...base,
      title: 'That was already done',
      what: info.message,
      fault: 'Nothing is broken — the action was already completed earlier.',
      fix: 'Refresh to see the latest state, then continue from there.',
      canRetry: true,
    };
  }
  if (info.status === 413 || info.code === 'PAYLOAD_TOO_LARGE') {
    return {
      ...base,
      title: 'That image is too large',
      what: info.message,
      fault: 'The file is bigger than the 500KB limit (not a system problem).',
      fix: 'Choose a smaller photo. Phone photos taken in the app are compressed automatically.',
      canRetry: false,
    };
  }
  if (info.status === 422 || info.code === 'VALIDATION_ERROR') {
    const firstField = Object.values(info.fields || {}).find(Boolean);
    return {
      ...base,
      title: 'Please check the highlighted fields',
      what: firstField || info.message,
      fault: 'Some details need a small fix — nothing is broken.',
      fix: 'Correct the field marked in red, then try again.',
      canRetry: false,
    };
  }
  if (info.status === 429 || ['RATE_LIMITED', 'OTP_COOLDOWN', 'OTP_LOCKED', 'LOGIN_RATE_LIMITED', 'INVOICE_RATE_LIMITED', 'MONEY_RATE_LIMITED', 'OTP_RATE_LIMITED', 'EMAIL_RATE_LIMITED', 'PDF_RATE_LIMITED'].includes(info.code)) {
    const seconds = info.retryAfterSeconds;
    const waitText = seconds ? `${seconds} second${seconds === 1 ? '' : 's'}` : 'a little (about a minute)';
    return {
      ...base,
      title: 'Too many tries — take a short break',
      what: info.message,
      fault: "This is a security check, not an error with you.",
      fix: info.fix || `Wait ${waitText}, then try again.`,
      canRetry: true,
    };
  }
  if (info.code === 'QUERY_TIMEOUT') {
    return {
      ...base,
      title: 'That took too long',
      what: info.message,
      fault: "It's on our side — the request was slow, your data is safe.",
      fix: info.fix || 'Please try again in a moment.',
      canRetry: true,
    };
  }
  if (['PAYMENT_PROVIDER_DOWN', 'PAYMENT_PROVIDER_ERROR', 'PAYMENTS_NOT_CONFIGURED', 'ONLINE_PAYMENT_UNAVAILABLE'].includes(info.code)) {
    return {
      ...base,
      title: 'Online payments are temporarily unavailable',
      what: info.message,
      fault: "It's the payment provider (Paystack) — not your data.",
      fix: info.fix || 'Try again in a minute, or use the bank transfer details on the invoice.',
      canRetry: info.code !== 'PAYMENTS_NOT_CONFIGURED',
    };
  }
  if (info.code === 'IDEMPOTENCY_IN_PROGRESS') {
    return {
      ...base,
      title: 'That request is already being processed',
      what: info.message,
      fault: 'Your first tap is already being handled — nothing was charged twice.',
      fix: info.fix || 'Wait a second, then check the result before trying again.',
      canRetry: true,
    };
  }
  if (info.code === 'IDEMPOTENCY_CONFLICT') {
    return {
      ...base,
      title: 'That request was already used',
      what: info.message,
      fault: 'Nothing is broken — a previous request used the same key with different details.',
      fix: info.fix || 'Start a fresh attempt and try again.',
      canRetry: false,
    };
  }
  if (info.code === 'EMAIL_SEND_FAILED' || info.code === 'EMAIL_NOT_CONFIGURED') {
    return {
      ...base,
      title: 'Email could not be sent',
      what: info.message,
      fault: "It's on our side — the email server did not accept the message.",
      fix: 'Use WhatsApp or Copy link instead. If email keeps failing, contact support.',
      canRetry: true,
    };
  }
  if (info.status >= 500) {
    return {
      ...base,
      title: 'Something went wrong on our side',
      what: info.message || 'Our server had a hiccup while handling this request.',
      fault: "It's our fault, not yours — your data is safe.",
      fix: info.fix || 'Wait a moment and try again. If it keeps happening, message support on WhatsApp.',
      canRetry: true,
    };
  }
  return base;
}

export function fieldError(fields: Record<string, string> | null | undefined, key: string): string {
  if (!fields) return '';
  return fields[key] || '';
}

/** Human readable first error from a fields map (for toasts / summaries). */
export function firstFieldError(fields: Record<string, string> | null | undefined): string {
  if (!fields) return '';
  const values = Object.values(fields).filter(Boolean);
  return values[0] || '';
}

/**
 * Scroll to and focus the first invalid field inside a form container so the user
 * immediately sees exactly which field needs fixing.
 */
export function focusFirstInvalid(container: HTMLElement | null | undefined, fields: Record<string, string>): void {
  const firstKey = Object.keys(fields || {})[0];
  if (!firstKey || typeof document === 'undefined') return;
  setTimeout(() => {
    const scope: ParentNode = container || document;
    const target =
      scope.querySelector<HTMLElement>(`[data-field="${firstKey}"]`) ||
      scope.querySelector<HTMLElement>('.invalid, [aria-invalid="true"]');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus({ preventScroll: true });
    }
  }, 30);
}

export function friendlyMessage(err: unknown): string {
  return extractApiError(err).message;
}
