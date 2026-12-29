import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.whenReady().then(() => {
    if (auth.isLoggedIn()) return true;
    return router.createUrlTree(['/auth'], { queryParams: { mode: 'login', returnUrl: state.url } });
  });
};
