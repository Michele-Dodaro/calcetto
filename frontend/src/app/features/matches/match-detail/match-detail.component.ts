import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { MatchStatus, RsvpValue } from '../../../core/models/match.models';

const STATUS_LABEL: Record<MatchStatus, string> = {
  APERTA: 'Aperta',
  CONFERMATA: 'Confermata',
  A_RISCHIO: 'A rischio',
  CHIUSA: 'Chiusa',
};

@Component({
  imports: [RouterLink],
  selector: 'app-match-detail',
  templateUrl: './match-detail.component.html',
  styleUrl: './match-detail.component.css',
})
export class MatchDetailComponent {
  protected readonly matchService = inject(MatchService);
  readonly id = input.required<string>();

  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly match = computed(
    () => this.matchService.state().matches.find((m) => m.id === this.id()) ?? null,
  );
  protected readonly state = computed(() => this.matchService.matchState(this.id()));
  protected readonly closed = computed(() => this.state()?.status === 'CHIUSA');
  protected readonly currentPlayer = computed(() => {
    const pid = this.matchService.currentPlayerId();
    return pid ? this.matchService.state().players.find((p) => p.id === pid) ?? null : null;
  });
  protected readonly currentRsvp = computed(() => {
    const pid = this.matchService.currentPlayerId();
    if (!pid) return null;
    return this.matchService.state().rsvps.find((r) => r.matchId === this.id() && r.playerId === pid) ?? null;
  });

  protected statusLabel(status: MatchStatus): string {
    return STATUS_LABEL[status];
  }

  protected statusClass(status: MatchStatus): string {
    return `badge badge-${status.toLowerCase()}`;
  }

  protected async answer(value: RsvpValue): Promise<void> {
    const player = this.currentPlayer();
    if (!player) {
      this.error.set('Seleziona prima il tuo nome.');
      return;
    }
    this.saving.set(true);
    try {
      await this.matchService.setRsvp(this.id(), player.id, value);
      this.error.set(null);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Errore.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async withdraw(): Promise<void> {
    await this.answer('NO');
  }

  protected rsvpLabel(playerId: string): string {
    const value = this.matchService
      .state()
      .rsvps.find((rsvp) => rsvp.matchId === this.id() && rsvp.playerId === playerId)?.value;
    return value === 'FORSE' ? 'Forse' : 'Ci sono';
  }
}
