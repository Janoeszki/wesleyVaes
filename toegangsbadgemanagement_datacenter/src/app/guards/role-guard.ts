import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/role';
import { Auth } from '../services/auth';

// Guard: checks whether the signed-in user has one of the required roles (UX layer).
export function roleGuard(...roles: Role[]): CanActivateFn {
  return async () => {
    // Inject before the first await to avoid NG0203
    const auth = inject(Auth);
    const router = inject(Router);

    if (!auth.user()) {
      await auth.loadMe();
    }

    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }

    return auth.hasRole(...roles) ? true : router.createUrlTree(['/dashboard']);
  };
}
