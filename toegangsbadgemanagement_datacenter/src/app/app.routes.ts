import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';
import { AccessCheck } from './pages/access-check/access-check';
import { BadgeownerDetail } from './pages/badgeowner-detail/badgeowner-detail';
import { BadgeownerNew } from './pages/badgeowner-new/badgeowner-new';
import { Badgeowners } from './pages/badgeowners/badgeowners';
import { Clients } from './pages/clients/clients';
import { Dashboard } from './pages/dashboard/dashboard';
import { Incidents } from './pages/incidents/incidents';
import { Locations } from './pages/locations/locations';
import { Login } from './pages/login/login';
import { Profile } from './pages/profile/profile';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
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
  {
    path: 'clients',
    component: Clients,
    canActivate: [roleGuard('noc_admin')],
  },
  {
    path: 'locations',
    component: Locations,
    canActivate: [roleGuard('noc_admin', 'security')],
  },
  {
    path: 'access-check',
    component: AccessCheck,
    canActivate: [roleGuard('noc_admin', 'security')],
  },
  {
    path: 'incidents',
    component: Incidents,
    canActivate: [roleGuard('noc_admin', 'security')],
  },
  { path: '**', redirectTo: 'dashboard' },
];
