import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';
import { BadgeownerDetail } from './pages/badgeowner-detail/badgeowner-detail';
import { BadgeownerNew } from './pages/badgeowner-new/badgeowner-new';
import { Badgeowners } from './pages/badgeowners/badgeowners';
import { Dashboard } from './pages/dashboard/dashboard';
import { Login } from './pages/login/login';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  {
    path: 'badgeowners',
    component: Badgeowners,
    canActivate: [roleGuard('noc_admin', 'security', 'client')],
  },
  {
    // Moet voor badgeowners/:id staan zodat 'new' niet als id wordt gelezen
    path: 'badgeowners/new',
    component: BadgeownerNew,
    canActivate: [roleGuard('noc_admin', 'client')],
  },
  {
    path: 'badgeowners/:id',
    component: BadgeownerDetail,
    canActivate: [roleGuard('noc_admin', 'security', 'client')],
  },
  { path: '**', redirectTo: 'dashboard' },
];
