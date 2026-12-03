import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MatchService } from '../services/match.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const matchService = inject(MatchService);
  const router = inject(Router);
  const playerId = auth.currentPlayerId();

  if (playerId && matchService.state().players.length === 0) {
    await matchService.refreshState();
  }

  const isValidPlayer = matchService.state().players.some((player) => player.id === playerId);
  if (playerId && isValidPlayer) {
    return true;
  }

  if (playerId) {
    auth.logout();
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};
