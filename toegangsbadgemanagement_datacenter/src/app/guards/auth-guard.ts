import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

// Verifieert de httpOnly-cookie bij elke routewissel of paginaverversing (F5).
export const authGuard: CanActivateFn = async () => {
  // Injecteren voor de eerste await om fout NG0203 te vermijden
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.loadMe();
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};
