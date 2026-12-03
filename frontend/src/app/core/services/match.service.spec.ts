import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppState, Match } from '../models/match.models';
import { ClockService } from './clock.service';
import { apiAuthInterceptor } from './api-auth.interceptor';
import { MatchService } from './match.service';

class FakeClock extends ClockService {
  constructor() {
    super();
  }

  override now(): Date {
    return new Date('2026-12-01T10:00:00');
  }
}

const futureMatch: Omit<Match, 'id'> = {
  date: '2026-12-10',
  startTime: '20:00',
  field: 'Campo 1',
  requiredPlayers: 10,
  closeOffsetMinutes: 120,
  riskOffsetMinutes: 1440,
};

const initialState: AppState = {
  players: [{ id: 'p-01', name: 'Giocatore 1' }],
  matches: [],
  rsvps: [],
};

@Component({ template: '' })
class LoginTestComponent {}

describe('MatchService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('calcetto.groupCode', '"codice"');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: LoginTestComponent }]),
        provideHttpClient(withInterceptors([apiAuthInterceptor])),
        provideHttpClientTesting(),
        { provide: ClockService, useValue: new FakeClock() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carica lo stato dal database e non salva il contenuto in localStorage', async () => {
    const service = TestBed.inject(MatchService);
    const loading = service.refreshState();
    const request = http.expectOne('http://localhost:8080/api/v1/state');

    expect(request.request.headers.get('X-Group-Code')).toBe('codice');
    request.flush(initialState);

    expect(await loading).toBe(true);
    expect(service.state()).toEqual(initialState);
    expect(localStorage.getItem('calcetto.matches')).toBeNull();
  });

  it('crea una partita usando l’ID generato dal backend', async () => {
    const service = TestBed.inject(MatchService);
    const match: Match = { ...futureMatch, id: '9dc8c38b-5774-4a2d-b7ba-5ff460b5a2a3' };
    const creation = service.createMatch(futureMatch);
    const request = http.expectOne('http://localhost:8080/api/v1/matches');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(futureMatch);
    request.flush(match, { status: 201, statusText: 'Created' });

    expect(await creation).toEqual(match);
    expect(service.matches()).toEqual([match]);
  });

  it('aggiorna lo stato solo con la risposta RSVP persistita dal backend', async () => {
    const service = TestBed.inject(MatchService);
    service.state.set({
      ...initialState,
      matches: [{ ...futureMatch, id: 'm-1' }],
    });
    const response = {
      matchId: 'm-1',
      playerId: 'p-01',
      value: 'SI' as const,
      answeredAt: '2026-12-01T10:00:00Z',
    };
    const update = service.setRsvp('m-1', 'p-01', 'SI');
    const request = http.expectOne(
      'http://localhost:8080/api/v1/matches/m-1/rsvps/p-01',
    );

    expect(request.request.method).toBe('PUT');
    request.flush(response);

    await update;
    expect(service.state().rsvps).toEqual([response]);
  });

  it('mostra gli errori HTTP e cancella lo stato non aggiornabile', async () => {
    const service = TestBed.inject(MatchService);
    service.state.set(initialState);
    const creation = service.createMatch(futureMatch);
    http.expectOne('http://localhost:8080/api/v1/matches').flush(
      { error: 'Codice di accesso non valido.' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(creation).rejects.toThrow('Codice di accesso non valido.');
    expect(service.error()).toBe('Codice di accesso non valido.');
    expect(service.state()).toEqual({ players: [], matches: [], rsvps: [] });
  });

  it('rifiuta dati della partita non validi senza chiamare il backend', async () => {
    const service = TestBed.inject(MatchService);

    await expect(service.createMatch({ ...futureMatch, field: ' ' })).rejects.toThrow(
      'Il campo è obbligatorio.',
    );
    http.expectNone('http://localhost:8080/api/v1/matches');
  });
});
