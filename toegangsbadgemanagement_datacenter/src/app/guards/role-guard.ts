import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/role';
import { Auth } from '../services/auth';

// Controleert of de ingelogde gebruiker een van de vereiste rollen bezit (UX-laag).
export function roleGuard(...roles: Role[]): CanActivateFn {
  return async () => {
    // Injecteren voor de eerste await om fout NG0203 te vermijden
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
