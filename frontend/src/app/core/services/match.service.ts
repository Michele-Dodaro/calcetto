import { Injectable, computed, inject, signal } from '@angular/core';
import { AppState, Match, MatchComputedState, RsvpValue } from '../models/match.models';
import { computeMatchState } from '../domain/match-rules.engine';
import { ClockService } from './clock.service';
import { AuthService } from './auth.service';
import { GameApiService } from './game-api.service';
import { apiErrorMessage, isUnauthorized } from './api-error';

const EMPTY_STATE: AppState = { players: [], matches: [], rsvps: [] };

@Injectable({ providedIn: 'root' })
export class MatchService {
  private readonly clock = inject(ClockService);
  private readonly auth = inject(AuthService);
  private readonly api = inject(GameApiService);

  readonly state = signal<AppState>(EMPTY_STATE);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly currentPlayerId = this.auth.currentPlayerId;

  readonly matches = computed(() =>
    [...this.state().matches].sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
    ),
  );

  readonly matchesByDate = computed(() => {
    const map = new Map<string, number>();
    for (const match of this.state().matches) {
      map.set(match.date, (map.get(match.date) ?? 0) + 1);
    }
    return map;
  });

  matchesOnDate(date: string): Match[] {
    return this.matches().filter((match) => match.date === date);
  }

  matchState(matchId: string): MatchComputedState | null {
    const current = this.state();
    const match = current.matches.find((item) => item.id === matchId);
    if (!match) {
      return null;
    }
    return computeMatchState(match, current.players, current.rsvps, this.clock.now());
  }

  async refreshState(): Promise<boolean> {
    this.loading.set(true);
    try {
      this.state.set(await this.api.getState());
      this.error.set(null);
      return true;
    } catch (error) {
      this.state.set(EMPTY_STATE);
      this.error.set(apiErrorMessage(error));
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  async createMatch(input: Omit<Match, 'id'>): Promise<Match> {
    this.validateMatch(input);
    try {
      const match = await this.api.createMatch({ ...input, field: input.field.trim() });
      this.state.update((current) => ({ ...current, matches: [...current.matches, match] }));
      this.error.set(null);
      return match;
    } catch (error) {
      if (isUnauthorized(error)) {
        this.state.set(EMPTY_STATE);
      }
      const message = apiErrorMessage(error);
      this.error.set(message);
      throw new Error(message);
    }
  }

  async setRsvp(matchId: string, playerId: string, value: RsvpValue): Promise<void> {
    try {
      const rsvp = await this.api.setRsvp(matchId, playerId, value);
      this.state.update((current) => ({
        ...current,
        rsvps: [
          ...current.rsvps.filter(
            (item) => item.matchId !== rsvp.matchId || item.playerId !== rsvp.playerId,
          ),
          rsvp,
        ],
      }));
      this.error.set(null);
    } catch (error) {
      if (isUnauthorized(error)) {
        this.state.set(EMPTY_STATE);
      }
      const message = apiErrorMessage(error);
      this.error.set(message);
      throw new Error(message);
    }
  }

  private validateMatch(input: Omit<Match, 'id'>): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new Error('La data non è valida.');
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.startTime)) {
      throw new Error("L'ora non è valida.");
    }
    if (!input.field.trim()) {
      throw new Error('Il campo è obbligatorio.');
    }
    if (!Number.isInteger(input.requiredPlayers) || input.requiredPlayers <= 0) {
      throw new Error('Il numero di giocatori deve essere un intero maggiore di zero.');
    }
    if (
      !Number.isInteger(input.closeOffsetMinutes) ||
      !Number.isInteger(input.riskOffsetMinutes) ||
      input.closeOffsetMinutes < 0 ||
      input.riskOffsetMinutes < 0
    ) {
      throw new Error('Le soglie devono essere espresse in minuti interi non negativi.');
    }
  }

}
