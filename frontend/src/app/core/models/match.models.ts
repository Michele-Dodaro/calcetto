export type RsvpValue = 'SI' | 'NO' | 'FORSE';

export interface Player {
  id: string;
  name: string;
}

export interface Match {
  id: string;
  /** ISO date 'YYYY-MM-DD' */
  date: string;
  /** 'HH:mm' */
  startTime: string;
  field: string;
  requiredPlayers: number;
  /** minuti prima dell'inizio in cui le risposte si chiudono (default 120 = 2h) */
  closeOffsetMinutes: number;
  /** minuti prima dell'inizio in cui la partita diventa "a rischio" (default 1440 = 24h) */
  riskOffsetMinutes: number;
}

export interface Rsvp {
  matchId: string;
  playerId: string;
  value: RsvpValue;
  /** ISO datetime: definisce l'ordine FIFO */
  answeredAt: string;
}

export type MatchStatus = 'APERTA' | 'CONFERMATA' | 'A_RISCHIO' | 'CHIUSA';

export interface MatchComputedState {
  status: MatchStatus;
  confirmed: Player[];
  waitlist: Player[];
  declined: Player[];
  pending: Player[];
  missingCount: number;
}

export interface AppState {
  players: Player[];
  matches: Match[];
  rsvps: Rsvp[];
}
