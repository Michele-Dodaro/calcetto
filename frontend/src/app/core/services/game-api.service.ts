import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppState, Match, Rsvp, RsvpValue } from '../models/match.models';

declare const __CALCETTO_API_ORIGIN__: string | undefined;

const API_ORIGIN =
  typeof __CALCETTO_API_ORIGIN__ === 'undefined'
    ? 'http://localhost:8080'
    : __CALCETTO_API_ORIGIN__;
const API_URL = `${API_ORIGIN}/api/v1`;

@Injectable({ providedIn: 'root' })
export class GameApiService {
  private readonly http = inject(HttpClient);

  verifyAccessCode(code: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${API_URL}/access`, null, {
        headers: new HttpHeaders({ 'X-Group-Code': code }),
      }),
    );
  }

  getState(): Promise<AppState> {
    return firstValueFrom(this.http.get<AppState>(`${API_URL}/state`));
  }

  createMatch(match: Omit<Match, 'id'>): Promise<Match> {
    return firstValueFrom(this.http.post<Match>(`${API_URL}/matches`, match));
  }

  setRsvp(matchId: string, playerId: string, value: RsvpValue): Promise<Rsvp> {
    return firstValueFrom(
      this.http.put<Rsvp>(`${API_URL}/matches/${matchId}/rsvps/${playerId}`, { value }),
    );
  }
}
