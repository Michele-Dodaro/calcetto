import { Routes } from '@angular/router';
import { MatchListComponent } from './features/matches/match-list/match-list.component';
import { MatchFormComponent } from './features/matches/match-form/match-form.component';
import { MatchDetailComponent } from './features/matches/match-detail/match-detail.component';
import { DayMatchesComponent } from './features/matches/day-matches/day-matches.component';
import { LoginComponent } from './features/login/login.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'matches' },
  { path: 'login', component: LoginComponent },
  { path: 'matches', component: MatchListComponent, canActivate: [authGuard] },
  { path: 'matches/new', component: MatchFormComponent, canActivate: [authGuard] },
  { path: 'matches/:id', component: MatchDetailComponent, canActivate: [authGuard] },
  { path: 'day/:date', component: DayMatchesComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'matches' },
];


