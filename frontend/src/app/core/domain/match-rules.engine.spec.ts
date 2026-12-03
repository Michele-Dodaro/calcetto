import { Match, Player, Rsvp } from '../models/match.models';
import {
  applyRsvp,
  canRespond,
  computeMatchState,
  computeStatus,
  matchStart,
} from './match-rules.engine';

const PLAYERS: Player[] = Array.from({ length: 14 }, (_, i) => ({
  id: `p-${String(i + 1).padStart(2, '0')}`,
  name: `Giocatore ${i + 1}`,
}));

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 'm-1',
    date: '2026-12-10',
    startTime: '20:00',
    field: 'Campo 1',
    requiredPlayers: 10,
    closeOffsetMinutes: 120,
    riskOffsetMinutes: 1440,
    ...overrides,
  };
}

/** now fisso: 2026-12-10 18:00 (2h prima dell'inizio) */
const NOW = new Date('2026-12-10T18:00:00');
const DAY_BEFORE = new Date('2026-12-09T18:00:00'); // 26h prima
const RISK_TIME = new Date('2026-12-09T20:00:00'); // 24h prima esatte

function si(matchId: string, playerId: string, minute: number): Rsvp {
  return {
    matchId,
    playerId,
    value: 'SI',
    answeredAt: new Date(2026, 11, 9, 10, minute).toISOString(),
  };
}

describe('computeStatus', () => {
  it('scenario 11: CHIUSA a 1h dall\'inizio (soglia 2h)', () => {
    const match = makeMatch();
    expect(computeStatus(match, 10, new Date('2026-12-10T19:00:00'))).toBe('CHIUSA');
  });

  it('non è CHIUSA a 2h e 1 minuto dall\'inizio', () => {
    const match = makeMatch();
    expect(computeStatus(match, 10, new Date('2026-12-10T17:59:00'))).toBe('CONFERMATA');
  });

  it('scenario 10: A_RISCHIO a 23h dall\'inizio con mancanti, non a 25h', () => {
    const match = makeMatch();
    expect(computeStatus(match, 8, new Date('2026-12-09T21:00:00'))).toBe('A_RISCHIO');
    expect(computeStatus(match, 8, DAY_BEFORE)).toBe('APERTA');
    expect(computeStatus(match, 8, RISK_TIME)).toBe('A_RISCHIO');
  });

describe('computeMatchState', () => {
  it('scenario 1: 10 "SI" su N=10 → tutti confermati, missing 0, CONFERMATA', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 10).map((p, i) => si(match.id, p.id, i));
    const state = computeMatchState(match, PLAYERS, rsvps, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(10);
    expect(state.missingCount).toBe(0);
    expect(state.status).toBe('CONFERMATA');
    expect(state.waitlist).toHaveLength(0);
  });

  it('scenario 2: l\'11° "SI" va in coda alla waitlist', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 11).map((p, i) => si(match.id, p.id, i));
    const state = computeMatchState(match, PLAYERS, rsvps, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(10);
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-11']);
    expect(state.missingCount).toBe(0);
  });

  it('scenario 3 (Caso A): ritiro confermato con riserva → prima riserva promossa', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 11).map((p, i) => si(match.id, p.id, i));
    const after = applyRsvp(rsvps, match, 'p-01', 'NO', DAY_BEFORE);
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed.map((p) => p.id)).not.toContain('p-01');
    expect(state.confirmed).toContainEqual({ id: 'p-11', name: 'Giocatore 11' });
    expect(state.waitlist).toHaveLength(0);
    expect(state.missingCount).toBe(0);
  });

  it('scenario 4 (Caso B): ritiro confermato senza riserve → missing aumenta', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 10).map((p, i) => si(match.id, p.id, i));
    const after = applyRsvp(rsvps, match, 'p-05', 'NO', DAY_BEFORE);
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(9);
    expect(state.missingCount).toBe(1);
    expect(state.status).toBe('APERTA');
  });

  it('scenario 5 (Caso C): ritiro riserva → waitlist si accorcia, confermati invariati', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 12).map((p, i) => si(match.id, p.id, i));
    const after = applyRsvp(rsvps, match, 'p-11', 'NO', DAY_BEFORE);
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(10);
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-12']);
  });

  it('scenario 6 (Caso D): risposta a partita CHIUSA → errore', () => {
    const match = makeMatch();
    expect(() => applyRsvp([], match, 'p-01', 'SI', NOW)).toThrow();
    expect(canRespond(match, NOW)).toBe(false);
  });

  it('scenario 7: "FORSE" in waitlist, mai promosso anche se unico', () => {
    const match = makeMatch();
    const rsvps = [
      ...PLAYERS.slice(0, 9).map((p, i) => si(match.id, p.id, i)),
      { matchId: match.id, playerId: 'p-10', value: 'FORSE' as const, answeredAt: new Date(2026, 11, 9, 10, 50).toISOString() },
      { matchId: match.id, playerId: 'p-11', value: 'FORSE' as const, answeredAt: new Date(2026, 11, 9, 10, 55).toISOString() },
    ];
    const state = computeMatchState(match, PLAYERS, rsvps, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(9);
    expect(state.missingCount).toBe(1);
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-10', 'p-11']);
  });

  it('scenario 8: cambio NO→SI rientra in coda col nuovo timestamp', () => {
    const match = makeMatch();
    const rsvps = PLAYERS.slice(0, 10).map((p, i) => si(match.id, p.id, i));
    let after: Rsvp[] = applyRsvp(rsvps, match, 'p-01', 'NO', new Date(2026, 11, 9, 9, 0));
    after = applyRsvp(after, match, 'p-01', 'SI', new Date(2026, 11, 9, 15, 0));
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(10);
    expect(state.confirmed[9].id).toBe('p-01');
  });

  it('scenario 9: cambio SI→NO da confermato promuove la prima SI della waitlist', () => {
    const match = makeMatch();
    const rsvps = [
      ...PLAYERS.slice(0, 10).map((p, i) => si(match.id, p.id, i)),
      si(match.id, 'p-11', 100),
      si(match.id, 'p-12', 101),
    ];
    const after = applyRsvp(rsvps, match, 'p-03', 'NO', DAY_BEFORE);
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed.map((p) => p.id)).toContain('p-11');
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-12']);
    expect(state.declined.map((p) => p.id)).toContain('p-03');
  });

  it('scenario 13: FIFO con tie-break stabile su playerId a pari timestamp', () => {
    const match = makeMatch({ requiredPlayers: 2 });
    const same = new Date(2026, 11, 9, 10, 0).toISOString();
    const rsvps: Rsvp[] = [
      { matchId: match.id, playerId: 'p-05', value: 'SI', answeredAt: same },
      { matchId: match.id, playerId: 'p-02', value: 'SI', answeredAt: same },
      { matchId: match.id, playerId: 'p-09', value: 'SI', answeredAt: same },
    ];
    const state = computeMatchState(match, PLAYERS, rsvps, DAY_BEFORE);
    expect(state.confirmed.map((p) => p.id)).toEqual(['p-02', 'p-05']);
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-09']);
  });

  it('scenario 14: pending corretto con gruppo di 14 e 6 risposte', () => {
    const match = makeMatch();
    const rsvps = [
      ...PLAYERS.slice(0, 5).map((p, i) => si(match.id, p.id, i)),
      { matchId: match.id, playerId: 'p-06', value: 'NO' as const, answeredAt: new Date(2026, 11, 9, 10, 5).toISOString() },
    ];
    const state = computeMatchState(match, PLAYERS, rsvps, DAY_BEFORE);
    expect(state.pending.map((p) => p.id)).toEqual([
      'p-07', 'p-08', 'p-09', 'p-10', 'p-11', 'p-12', 'p-13', 'p-14',
    ]);
    expect(state.declined.map((p) => p.id)).toEqual(['p-06']);
  });
});

describe('matchStart', () => {
  it('parsa data e ora', () => {
    expect(matchStart(makeMatch()).getHours()).toBe(20);
  });
});

  it('scenario 7b: il FORSE non viene promosso quando si libera un posto', () => {
    const match = makeMatch();
    const rsvps = [
      ...PLAYERS.slice(0, 10).map((p, i) => si(match.id, p.id, i)),
      { matchId: match.id, playerId: 'p-11', value: 'FORSE' as const, answeredAt: new Date(2026, 11, 9, 10, 50).toISOString() },
    ];
    const after = applyRsvp(rsvps, match, 'p-01', 'NO', DAY_BEFORE);
    const state = computeMatchState(match, PLAYERS, after, DAY_BEFORE);
    expect(state.confirmed).toHaveLength(9);
    expect(state.missingCount).toBe(1);
    expect(state.waitlist.map((p) => p.id)).toEqual(['p-11']);
  });

  it('scenario 10b: con posti pieni non è A_RISCHIO ma CONFERMATA', () => {
    const match = makeMatch();
    expect(computeStatus(match, 10, new Date('2026-12-09T21:00:00'))).toBe('CONFERMATA');
  });

  it('scenario 12: partita nel passato → CHIUSA', () => {
    const match = makeMatch({ date: '2026-01-01' });
    expect(computeStatus(match, 0, NOW)).toBe('CHIUSA');
  });
});

describe('canRespond', () => {
  it('true prima della chiusura, false dopo', () => {
    const match = makeMatch();
    expect(canRespond(match, DAY_BEFORE)).toBe(true);
    expect(canRespond(match, new Date('2026-12-10T19:00:00'))).toBe(false);
  });
});
