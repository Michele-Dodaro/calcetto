import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { MatchStatus } from '../../../core/models/match.models';
import { CalendarComponent } from '../calendar/calendar.component';

const STATUS_LABEL: Record<MatchStatus, string> = {
  APERTA: 'Aperta',
  CONFERMATA: 'Confermata',
  A_RISCHIO: 'A rischio',
  CHIUSA: 'Chiusa',
};

@Component({
  imports: [RouterLink, CalendarComponent],
  selector: 'app-match-list',
  templateUrl: './match-list.component.html',
  styleUrl: './match-list.component.css',
})
export class MatchListComponent {
  private readonly router = inject(Router);
  protected readonly matchService = inject(MatchService);

  protected statusLabel(status: MatchStatus): string {
    return STATUS_LABEL[status];
  }

  protected statusClass(status: MatchStatus): string {
    return `badge badge-${status.toLowerCase()}`;
  }

  protected matchState(id: string) {
    return this.matchService.matchState(id);
  }

  protected openDay(date: string): void {
    void this.router.navigate(['/day', date]);
  }

  protected reload(): void {
    void this.matchService.refreshState();
  }
}

