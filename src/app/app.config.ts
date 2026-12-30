import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

/**
 * After a new deployment, an already-open tab may fail to lazy-load a route chunk.
 * Recover by loading the latest version once (rate-limited to avoid reload loops).
 */
function handleNavigationError(error: { error?: unknown }): void {
  const message = String((error?.error as any)?.message || error?.error || '');
  if (/dynamically imported module|Loading chunk|Importing a module script failed|Failed to fetch/i.test(message)) {
    try {
      const last = Number(sessionStorage.getItem('ro_chunk_reload') || '0');
      if (Date.now() - last > 30000) {
        sessionStorage.setItem('ro_chunk_reload', String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withNavigationErrorHandler(handleNavigationError)
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
