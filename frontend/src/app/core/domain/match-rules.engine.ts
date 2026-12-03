import { Match, MatchComputedState, MatchStatus, Player, Rsvp, RsvpValue } from '../models/match.models';

/** Ritorna la data-ora di inizio della partita. */
export function matchStart(match: Match): Date {
  return new Date(`${match.date}T${match.startTime}:00`);
}

/** Priorità: CHIUSA > A_RISCHIO > CONFERMATA > APERTA. */
export function computeStatus(match: Match, confirmedCount: number, now: Date): MatchStatus {
  const start = matchStart(match).getTime();
  const t = now.getTime();
  if (t >= start - match.closeOffsetMinutes * 60_000) {
    return 'CHIUSA';
  }
  const missing = Math.max(0, match.requiredPlayers - confirmedCount);
  if (missing > 0 && t >= start - match.riskOffsetMinutes * 60_000) {
    return 'A_RISCHIO';
  }
  if (confirmedCount >= match.requiredPlayers) {
    return 'CONFERMATA';
  }
  return 'APERTA';
}

/** Le risposte sono consentite solo finché la partita non è CHIUSA. */
export function canRespond(match: Match, now: Date): boolean {
  return computeStatus(match, Number.POSITIVE_INFINITY, now) !== 'CHIUSA';
}

function fifoCompare(a: Rsvp, b: Rsvp): number {
  const byTime = a.answeredAt.localeCompare(b.answeredAt);
  if (byTime !== 0) {
    return byTime;
  }
  // tie-break stabile a pari timestamp
  return a.playerId.localeCompare(b.playerId);
}

/**
 * Calcola lo stato derivato della partita. Funzione pura: nessuna mutazione.
 * - confermati: primi N "SI" per answeredAt (FIFO);
 * - waitlist: "SI" oltre N + tutte le "FORSE", in ordine FIFO (le FORSE non sono promuovibili);
 * - il subentro automatico è implicito: se un confermato passa a "NO", al prossimo
 *   ricalcolo la prima "SI" della waitlist entra tra i confermati.
 */
export function computeMatchState(
  match: Match,
  players: Player[],
  rsvps: Rsvp[],
  now: Date,
): MatchComputedState {
  const byId = new Map(players.map((p) => [p.id, p]));
  const matchRsvps = rsvps
    .filter((r) => r.matchId === match.id && byId.has(r.playerId))
    .sort(fifoCompare);

  const confirmed: Player[] = [];
  const waitlist: Player[] = [];
  const declined: Player[] = [];
  const answered = new Set<string>();

  for (const r of matchRsvps) {
    const player = byId.get(r.playerId)!;
    answered.add(r.playerId);
    if (r.value === 'NO') {
      declined.push(player);
    } else if (r.value === 'SI') {
      if (confirmed.length < match.requiredPlayers) {
        confirmed.push(player);
      } else {
        waitlist.push(player);
      }
    } else {
      waitlist.push(player);
    }
  }

  const pending = players.filter((p) => !answered.has(p.id));
  const missingCount = Math.max(0, match.requiredPlayers - confirmed.length);
  const status = computeStatus(match, confirmed.length, now);

  return { status, confirmed, waitlist, declined, pending, missingCount };
}

/**
 * Upsert immutabile della risposta di un giocatore. Il timestamp si aggiorna a ogni
 * modifica (chi modifica "riparte in coda"). Rifiuta se le risposte sono chiuse.
 */
export function applyRsvp(
  rsvps: Rsvp[],
  match: Match,
  playerId: string,
  value: RsvpValue,
  now: Date,
): Rsvp[] {
  if (!canRespond(match, now)) {
    throw new Error('Risposte chiuse per questa partita.');
  }
  const answeredAt = now.toISOString();
  const index = rsvps.findIndex((r) => r.matchId === match.id && r.playerId === playerId);
  if (index === -1) {
    return [...rsvps, { matchId: match.id, playerId, value, answeredAt }];
  }
  return rsvps.map((r, i) => (i === index ? { ...r, value, answeredAt } : r));
}
