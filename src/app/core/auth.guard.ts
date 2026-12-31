import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.whenReady().then(() => {
    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/auth'], { queryParams: { mode: 'login', returnUrl: state.url } });
    }
    const url = (state.url || '').split('?')[0];
    // Staff with a temporary password must choose their own password first.
    if (auth.mustChangePassword()) {
      return url === '/change-password' ? true : router.createUrlTree(['/change-password']);
    }
    if (auth.isStaff()) {
      const allowed = url === '/staff' || url === '/invoices/new' || url === '/change-password';
      return allowed ? true : router.createUrlTree(['/staff']);
    }
    // Owners never use the staff workspace.
    if (url === '/staff') return router.createUrlTree(['/dashboard']);
    return true;
  });
};
