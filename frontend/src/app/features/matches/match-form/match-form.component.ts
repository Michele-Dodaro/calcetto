import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../core/services/match.service';
import { CalendarComponent } from '../calendar/calendar.component';

@Component({
  imports: [FormsModule, RouterLink, CalendarComponent],
  selector: 'app-match-form',
  templateUrl: './match-form.component.html',
  styleUrl: './match-form.component.css',
})
export class MatchFormComponent {
  private readonly matchService = inject(MatchService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly date = signal(this.route.snapshot.queryParamMap.get('date') ?? '');
  protected readonly startTime = signal('20:00');
  protected readonly field = signal('');
  protected readonly requiredPlayers = signal(10);
  protected readonly closeOffsetMinutes = signal(120);
  protected readonly riskOffsetMinutes = signal(1440);
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected async submit(): Promise<void> {
    if (!this.date() || !this.startTime() || !this.field().trim()) {
      this.error.set('Data, ora e campo sono obbligatori.');
      return;
    }
    if (this.requiredPlayers() <= 0) {
      this.error.set('Il numero di giocatori deve essere maggiore di zero.');
      return;
    }
    this.saving.set(true);
    try {
      const match = await this.matchService.createMatch({
        date: this.date(),
        startTime: this.startTime(),
        field: this.field().trim(),
        requiredPlayers: this.requiredPlayers(),
        closeOffsetMinutes: this.closeOffsetMinutes(),
        riskOffsetMinutes: this.riskOffsetMinutes(),
      });
      this.error.set(null);
      void this.router.navigate(['/matches', match.id]);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Impossibile creare la partita.');
    } finally {
      this.saving.set(false);
    }
  }
}

