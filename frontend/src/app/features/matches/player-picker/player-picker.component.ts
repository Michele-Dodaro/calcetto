import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-player-picker',
  template: `
    @if (matchService.currentPlayerId(); as currentId) {
      <p class="logged">
        Ciao, <strong>{{ playerName(currentId) }}</strong>!
        <button type="button" class="link" (click)="changePlayer()">Cambia utente</button>
        <button type="button" class="link" (click)="logout()">Esci</button>
      </p>
    } @else {
      <label class="picker">
        Chi sei?
        <select [value]="''" (change)="onSelect($event)">
          <option value="" disabled selected>Seleziona il tuo nome…</option>
          @for (player of matchService.state().players; track player.id) {
            <option [value]="player.id">{{ player.name }}</option>
          }
        </select>
      </label>
    }
  `,
  styles: `
    .picker { display: flex; gap: .5rem; align-items: center; font-weight: 600; }
    select { padding: .4rem .6rem; border: 1px solid #dadce0; border-radius: .35rem; font-size: 1rem; }
    .logged { display: flex; gap: .5rem; align-items: center; }
    .link { background: none; border: none; color: #fff1a8; cursor: pointer; text-decoration: underline; text-underline-offset: .15em; font-size: 1rem; }
  `,
})
export class PlayerPickerComponent {
  protected readonly matchService = inject(MatchService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  /** Se true, il componente è disabilitato (usato dove serve). */
  readonly disabled = input<boolean>(false);

  protected playerName(id: string): string {
    return this.matchService.state().players.find((p) => p.id === id)?.name ?? id;
  }

  protected onSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) {
      this.auth.login(value);
    }
  }

  protected changePlayer(): void {
    this.auth.changePlayer();
    void this.router.navigate(['/login']);
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}

