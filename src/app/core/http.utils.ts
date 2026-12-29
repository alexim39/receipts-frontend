import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorInfo {
  status: number;
  code: string;
  message: string;
  fields: Record<string, string>;
  meta: Record<string, any>;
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
