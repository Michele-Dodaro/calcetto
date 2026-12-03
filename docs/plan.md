# Piano Tecnico — Gestione Partite di Calcetto

Versione: 1.0 · Data: 2026-12-03 · Fonte: `docs/spec.md` + `.clinerules/angular.md`

## 1. Modelli TypeScript (`src/app/core/models/`)

```ts
export type RsvpValue = 'SI' | 'NO' | 'FORSE';

export interface Player {
  id: string;      // es. 'p-01'
  name: string;
}

export interface Match {
  id: string;
  date: string;            // ISO date 'YYYY-MM-DD'
  startTime: string;       // 'HH:mm'
  field: string;
  requiredPlayers: number; // default 10
  closeOffsetMinutes: number;  // default 120 (2h prima)
  riskOffsetMinutes: number;   // default 1440 (24h prima)
}

export interface Rsvp {
  matchId: string;
  playerId: string;
  value: RsvpValue;
  answeredAt: string;      // ISO datetime: ordina FIFO
}

export type MatchStatus = 'APERTA' | 'CONFERMATA' | 'A_RISCHIO' | 'CHIUSA';

export interface MatchComputedState {
  status: MatchStatus;
  confirmed: Player[];      // primi N per answeredAt tra i 'SI'
  waitlist: Player[];       // 'SI' oltre N + 'FORSE', in ordine FIFO
  declined: Player[];
  pending: Player[];        // senza risposta
  missingCount: number;     // max(0, N - confirmed.length)
}

export interface AppState {
  players: Player[];
  matches: Match[];
  rsvps: Rsvp[];
}
```

## 2. Motore di Dominio Puro (`src/app/core/domain/match-rules.engine.ts`)

Funzioni pure, zero dipendenze da Angular/DOM, testabili direttamente:

- `computeMatchState(match, players, rsvps, now: Date): MatchComputedState`
  - ordina le risposte `SI` per `answeredAt` crescente: le prime N sono `confirmed`, le successive in waitlist;
  - le `FORSE` stanno in waitlist in ordine FIFO ma non sono promuovibili (la promozione prende solo la prima `SI` idonea);
  - `pending` = giocatori del gruppo senza risposta per la partita;
  - `missingCount = max(0, N - confirmed.length)`.
- `computeStatus(match, confirmedCount, now: Date): MatchStatus` — priorità CHIUSA > A_RISCHIO > CONFERMATA > APERTA.
- `applyRsvp(rsvps, match, playerId, value, now): Rsvp[]` — funzione pura che ritorna il **nuovo array di risposte** della partita: upsert con `answeredAt = now`; throw se CHIUSA. Il subentro è deterministico: ritirarsi = cambiare risposta in `NO` e la prima `SI` in waitlist sale automaticamente al prossimo ricalcolo.
- `canRespond(match, now): boolean` — false se CHIUSA.

**Nota progettuale:** derivare confermati e lista d'attesa dal timestamp di risposta "Ci sono" garantisce che il subentro automatico avvenga in modo deterministico e senza bug di sincronizzazione: non esiste operazione "promuovi", esiste solo il ricalcolo.

**Clock:** `now` è sempre un parametro esplicito; i servizi lo ricevono da `ClockService` (sostituibile nei test per simulare soglie -2h/-24h).

## 3. Persistenza Locale (`src/app/core/services/`)

- PostgreSQL è la fonte persistente; `backend/` esegue le migrazioni Flyway e serve le API.
- `LocalStorageService` resta solo per codice d'accesso e identità selezionata; nessun fallback a seed se il backend non è disponibile.
- La migrazione iniziale crea `players`, `matches` e `participations`, vincolo univoco `(match_id, player_id)` e seed dei 14 giocatori (nessuna partita/risposta demo).
- Docker Compose avvia PostgreSQL con volume persistente; credenziali DB locali configurabili via `.env`, non committare file `.env`.

## 4. Servizi applicativi

- `GameApiService`: chiamate HTTP per accesso, stato aggregato, creazione partite e RSVP. Errori espliciti; nessuna persistenza locale dei dati applicativi.
- `AuthService`: verifica il codice condiviso con `POST /api/v1/access` e `X-Group-Code`; conserva codice e playerId in localStorage per la sessione persistente del browser.
- Interceptor HTTP: allega `X-Group-Code` alle API; su `401` cancella l'accesso e riporta alla pagina d'ingresso.
- `MatchService`: mantiene lo stato ricevuto dalle API in signals; invia le mutazioni al backend e aggiorna lo stato usando le risposte persistite dal server.
- Il backend applica i controlli temporali e serializza gli RSVP concorrenti in transazione; il client calcola solo le viste aggregate.
- `Clock`: iniettato nel backend e usato dal client per le funzioni pure di dominio Angular.

## 5. Albero Componenti UI (`src/app/features/matches/`, standalone + routing)

```
AppComponent
└── (router-outlet)
    ├── AccessComponent           /login — codice condiviso + scelta giocatore
    ├── MatchListComponent      /matches — calendario e lista partite con badge stato
    ├── MatchFormComponent      /matches/new — form creazione (US1)
    └── MatchDetailComponent    /matches/:id — dashboard stato (US3) + identità + rispondi/ritira (US2/US4)
        └── PlayerPickerComponent — identità selezionata / cambio identità
```

Flusso: API → `GameApiService` → signals/computed → template. Le mutazioni passano solo dal service API; non esiste un reset dei dati demo.

## 6. Strategia di Test

Scenari su `computeMatchState` / `applyRsvp`:
1. 10 "SI" su N=10 → tutti confermati, missing 0, CONFERMATA.
2. 11° "SI" → in coda alla waitlist.
3. Ritiro confermato con riserva "SI" → prima riserva promossa (Caso A).
4. Ritiro confermato senza riserve → missing aumenta (Caso B).
5. Ritiro riserva → waitlist si accorcia, confermati invariati (Caso C).
6. Risposta a partita CHIUSA → throw / `canRespond` false (Caso D).
7. "FORSE" → in waitlist, mai promosso.
8. Cambio NO→SI → rientra in coda col nuovo timestamp.
9. Cambio SI→NO da confermato e da waitlist.
10. A_RISCHIO a 23h dall'inizio con mancanti; non a 25h.
11. CHIUSA a 1h dall'inizio (soglia 2h).
12. Partita nel passato → CHIUSA.
13. FIFO: tie-break stabile su playerId a pari timestamp.
14. `pending` corretto con gruppo di 14 e 6 risposte.

Test backend attuali: verifica codice corretto/errato/mancante, preflight CORS, persistenza RSVP, partita chiusa e partita inesistente. Test Angular: `HttpTestingController` per URL/header/payload/errori e stato aggiornato dal server. Esecuzione delle migrazioni/seed e verifica end-to-end con PostgreSQL sono il controllo T28.

## 8. Evolutive (Change #1)

- **Login simulato:** `AuthService` con `currentPlayerId = signal<string | null>` persistito su `localStorage` (`calcetto.currentUser`); `login(playerId)`, `logout()`. `MatchService` delega a `AuthService` per l'identità; `PlayerPickerComponent` usa il service (non più un signal locale).
- **Calendario:** componente riusabile `CalendarComponent` (standalone): griglia 7 colonne lun→dom, mese navigabile con signals (`year`, `month`), output `daySelect(date: string)`, input `markedDates: Map<string, number>` (data → n. partite). Giorni del passato disabilitati. Usato in `MatchFormComponent` (selezione data) e in `MatchListComponent` (vista prenotazioni con indicatori).
- **Vista giorno:** `DayMatchesComponent` (`/day/:date`): elenco partite del giorno con stato e confermati/mancanti; se nessuna partita, CTA "Crea partita il {data}" che naviga a `/matches/new?date=...` precompilando il calendario del form.
- **Tema campo da calcio:** `styles.css` globale con palette verde prato + linee bianche (header a "campo", card con bordo bianco, badge stati); niente librerie esterne.

### Nuovi task (Fase 6)
Vedi `docs/tasks.md` T16–T20.


- App creata con `npx -y @angular/cli@22 new calcetto --directory frontend --skip-git --style css --routing --ssr=false --zoneless --ai-config none` (come da README).
- `tsconfig`: `strict: true` (default Angular).
- Esecuzione: `npm start` su http://localhost:4200; test con `npm test`.

## 9. Evolutiva (Change #2 — PostgreSQL locale e Spring Boot)

### Struttura
```
backend/
├── pom.xml
├── mvnw / mvnw.cmd
└── src/main/
    ├── java/.../api/       REST controller, DTO, error handling, filtro accesso
    ├── java/.../domain/    entità e regole di dominio
    ├── java/.../repository/ Spring Data JPA
    └── resources/db/migration/ Flyway
compose.yaml                PostgreSQL locale con volume persistente
```

### API REST (prefisso `/api/v1`)
- `POST /access` — valida il codice nell'header `X-Group-Code`, risponde `204` se valido.
- `GET /players` — gruppo statico iniziale.
- `GET /state` — stato aggregato di giocatori, partite e risposte per alimentare signals e motore di dominio Angular.
- `POST /matches` — valida e crea una partita.
- `PUT /matches/{matchId}/rsvps/{playerId}` — crea o aggiorna la risposta; valori `SI`, `NO`, `FORSE`.
- Tutte le API richiedono codice condiviso; nessun endpoint per reset dati o gestione pubblica giocatori. CORS è limitato all'origin configurato per Angular.

### Backend
- Java 21, Spring Boot 4.0.0, Maven Wrapper.
- Spring Web MVC, Validation, Spring Data JPA, PostgreSQL, Flyway.
- Variabili di ambiente obbligatorie: `GROUP_ACCESS_CODE`; configurabili `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGIN`.
- Migrazioni versionate; transazione e lock partita durante l'upsert RSVP; vincolo DB univoco per risposta/giocatore/partita.
- Risposta `401` per codice mancante/errato; `400` per validazione; `404` per partita/giocatore inesistente; errori JSON leggibili dal frontend.

### Avvio locale
1. `docker compose up -d postgres`
2. impostare `GROUP_ACCESS_CODE` in ambiente (mai committare il valore).
3. in `backend/`: `.\mvnw.cmd spring-boot:run`
4. in `frontend/`: `npm start`

### Test e dati
- Test unitari di service e controllo codice; test Angular con `HttpTestingController`.
- Frontend senza seed o risposte d'esito positive simulate. La prima migrazione inserisce solo i 14 giocatori; i dati demo localStorage non vengono importati.
