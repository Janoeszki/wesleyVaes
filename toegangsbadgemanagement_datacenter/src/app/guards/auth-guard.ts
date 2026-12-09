import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

// Guard: verifies the httpOnly cookie on route entry or page refresh (F5).
export const authGuard: CanActivateFn = async () => {
  // Inject before the first await to avoid NG0203
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.loadMe();
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};
