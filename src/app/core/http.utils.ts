import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorInfo {
  status: number;
  code: string;
  message: string;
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
    fields: {},
    meta: {},
  };
  if (err instanceof HttpErrorResponse) {
    info.status = err.status;
    const body = err.error;
    if (body && typeof body === 'object' && body.error && typeof body.error === 'object') {
      info.code = body.error.code || info.code;
      info.message = body.error.message || info.message;
      info.fields = body.error.fields || {};
      info.meta = body.error.meta || {};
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
        fields: (errOrInfo as any).fields || {},
        meta: (errOrInfo as any).meta || {},
      }
    : extractApiError(errOrInfo);

  const base: ErrorCopy = {
    title: "Something didn't work",
    what: info.message || 'We could not complete that request.',
    fault: 'We could not tell exactly why.',
    fix: 'Try again in a moment. If it keeps happening, contact support on WhatsApp.',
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
  if (info.status === 409 || info.code === 'INVOICE_ALREADY_PAID' || info.code === 'ALREADY_REVERSED' || info.code === 'CONFLICT') {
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
  if (info.status === 429 || ['RATE_LIMITED', 'OTP_COOLDOWN', 'OTP_LOCKED'].includes(info.code)) {
    return {
      ...base,
      title: 'Too many tries — take a short break',
      what: info.message,
      fault: "This is a security check, not an error with you.",
      fix: 'Wait a little (about a minute), then try again.',
      canRetry: true,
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
      what: 'Our server had a hiccup while handling this request.',
      fault: "It's our fault, not yours — your data is safe.",
      fix: 'Wait a moment and try again. If it keeps happening, message support on WhatsApp.',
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
