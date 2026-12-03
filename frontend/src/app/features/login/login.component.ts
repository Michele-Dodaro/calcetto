import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MatchService } from '../../core/services/match.service';
import { apiErrorMessage } from '../../core/services/api-error';

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly matchService = inject(MatchService);
  protected readonly selectedPlayerId = signal('');
  protected readonly groupCode = signal(this.auth.groupAccessCode() ?? '');
  protected readonly accessVerified = computed(() => this.auth.groupAccessCode() !== null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    if (this.accessVerified() && this.matchService.state().players.length === 0) {
      void this.loadPlayers();
    }
  }

  protected async verifyCode(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.auth.verifyGroupCode(this.groupCode());
      await this.loadPlayers();
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadPlayers(): Promise<void> {
    this.loading.set(true);
    const loaded = await this.matchService.refreshState();
    if (!loaded) {
      this.error.set(this.matchService.error());
    }
    this.loading.set(false);
  }

  protected login(): void {
    const playerId = this.selectedPlayerId();
    if (!this.matchService.state().players.some((player) => player.id === playerId)) {
      this.error.set('Seleziona un giocatore valido.');
      return;
    }

    try {
      this.auth.login(playerId);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Impossibile accedere.');
      return;
    }
    this.error.set(null);
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/matches';
    const safeReturnUrl =
      returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/matches';
    void this.router.navigateByUrl(safeReturnUrl);
  }
}
