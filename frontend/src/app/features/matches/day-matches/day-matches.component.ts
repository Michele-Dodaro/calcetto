import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { MatchStatus } from '../../../core/models/match.models';

const STATUS_LABEL: Record<MatchStatus, string> = {
  APERTA: 'Aperta',
  CONFERMATA: 'Confermata',
  A_RISCHIO: 'A rischio',
  CHIUSA: 'Chiusa',
};

@Component({
  imports: [RouterLink],
  selector: 'app-day-matches',
  templateUrl: './day-matches.component.html',
  styleUrl: './day-matches.component.css',
})
export class DayMatchesComponent {
  private readonly matchService = inject(MatchService);
  readonly date = input.required<string>();

  protected readonly matches = computed(() => this.matchService.matchesOnDate(this.date()));

  protected readonly prettyDate = computed(() => {
    const [y, m, d] = this.date().split('-').map(Number);
    return new Date(y, (m ?? 1) - 1, d).toLocaleDateString('it-IT', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  });

  protected statusLabel(status: MatchStatus): string {
    return STATUS_LABEL[status];
  }

  protected statusClass(status: MatchStatus): string {
    return `badge badge-${status.toLowerCase()}`;
  }

  protected matchState(id: string) {
    return this.matchService.matchState(id);
  }
}
