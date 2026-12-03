# Task — Gestione Partite di Calcetto

Fonte: `docs/plan.md`. Spuntare ogni task al completamento; commit dopo ogni task.

Le fasi 1–6 descrivono la demo Angular. Change #2 sostituisce la persistenza locale e il login simulato; i task nuovi in fondo sono la fonte di verità per il passaggio allo stack full-stack.

## Fase 1 — Setup & Modelli
- [x] `T01`: Creare l'app Angular 22 in `frontend/` con `npx -y @angular/cli@22 new calcetto --directory frontend --skip-git --style css --routing --ssr=false --zoneless --ai-config none`; verificare `npm start`.
- [x] `T02`: Creare `src/app/core/models/match.models.ts` con `RsvpValue`, `Player`, `Match`, `Rsvp`, `MatchStatus`, `MatchComputedState`, `AppState` (strict mode).
- [x] `T03`: Creare `src/app/core/services/seed.ts` con 14 amici di esempio (id `p-01`…`p-14`).

## Fase 2 — Core Domain & Unit Test
- [x] `T04`: Implementare `src/app/core/domain/match-rules.engine.ts`: `computeStatus`, `canRespond`, `applyRsvp`, `computeMatchState` (funzioni pure; FIFO su `answeredAt`, tie-break su playerId; "FORSE" in waitlist non promuovibile; priorità stati CHIUSA > A_RISCHIO > CONFERMATA > APERTA).
- [x] `T05`: Unit test del motore: scenari 1–14 di `docs/plan.md` §6 (posti limitati, 11° in lista, subentro casi A/B/C/D, Forse, cambio risposta, soglie temporali, partita nel passato, pending). Tutti verdi con `npm test`.

## Fase 3 — Persistenza & State Service
- [x] `T06`: `LocalStorageService` (wrapper tipizzato, try/catch, chiavi `calcetto.*`) e `StorageService` (`loadState`, `saveState`, `resetDemoData`).
- [x] `T07`: `ClockService` (`now(): Date`) e `MatchService` con signals (`state`, `matches`, `matchState(id)`, `currentPlayerId`, `createMatch`, `setRsvp`, `resetDemoData`), mutazioni immutabili + persistenza.
- [x] `T08`: Unit test servizio: setRsvp persiste e aggiorna i signals; resetDemoData ripristina il seed.

## Fase 4 — UI Features
- [x] `T09`: Routing + `MatchListComponent` (`/matches`): lista partite con badge stato, link "Nuova partita", pulsante "Reset dati demo".
- [x] `T10`: `MatchFormComponent` (`/matches/new`): form data, ora, campo, postiRichiesti (default 10), soglie chiusura/rischio (default 2h/24h); validazioni US1.
- [x] `T11`: `PlayerPickerComponent`: selezione identità dalla lista del gruppo (no login).
- [x] `T12`: `MatchDetailComponent` (`/matches/:id`): dashboard US3 (confermati, lista d'attesa numerata FIFO con "Forse", assenti, non risposti, posti mancanti) + pulsanti "Ci sono / Non ci sono / Forse" e ritiro (US2/US4), UI disabilitata se CHIUSA.
- [x] `T13`: Verifica manuale end-to-end su http://localhost:4200: creazione, 14 risposte (10 confermati + 4 in lista), ritiro con subentro, reset demo.

## Fase 6 — Evolutive (Change #1)
- [x] `T16`: `AuthService` (login simulato persistito su localStorage) + integrazione in `MatchService` e `PlayerPickerComponent`; unit test login/logout/persistenza.
- [x] `T17`: `CalendarComponent` riusabile (griglia mensile 7 colonne, navigazione mese, indicatori partite, giorni passati disabilitati); unit test generazione griglia.
- [x] `T18`: `MatchFormComponent` usa il calendario per la data (con precompilazione via query param `date`); route `/day/:date` con `DayMatchesComponent` (elenco partite del giorno + CTA crea).
- [x] `T19`: Tema CSS "campo da calcio" globale (verde prato, linee bianche, badge coerenti) su shell, card e calendario.
- [x] `T20`: Verifica: suite test completa verde, build pulita, verifica manuale login persistente + calendario + vista giorno.

## Fase 5 — Simulatore temporale (supporto test, senza controlli UI)
- [x] `T14`: Simulazione dell'offset temporale mantenuta come supporto ai test del servizio; i controlli non sono esposti nell'interfaccia.
- [x] `T15`: Build di produzione pulita (`npm run build`) e suite test completa verde.

## Fase 7 — PostgreSQL e backend Spring Boot (Change #2)
- [x] `T21`: Aggiornare architettura e decisioni SDD per PostgreSQL locale, API, codice condiviso e nessuna importazione dei dati demo.
- [x] `T22`: Creare backend Java 21/Spring Boot con Maven Wrapper e configurazione esterna; aggiungere Docker Compose per PostgreSQL locale.
- [x] `T23`: Aggiungere migrazioni Flyway per giocatori, partite, risposte, vincoli e seed dei 14 giocatori; nessun endpoint di reset demo.
- [x] `T24`: Implementare API REST protette dal codice condiviso, DTO/validazione/errori, lock transazionali sulle risposte e test backend.
- [x] `T25`: Sostituire in Angular storage dati/demo con client HTTP; implementare accesso con codice condiviso, scelta giocatore e gestione `401`/errori.
- [x] `T26`: Collegare calendario, dettaglio, creazione e RSVP alle API; rimuovere reset demo e aggiornare test dei client.
- [x] `T27`: Aggiornare README con avvio locale, variabili necessarie e flusso di verifica.
- [ ] `T28`: Verificare test/build backend e frontend e avvio locale Postgres/API/browser.

Nota T28: test backend e frontend e build Angular passano. PostgreSQL è stato avviato sulla porta locale 5433; le due migrazioni sono state applicate e il seed di 14 giocatori verificato. Resta da verificare il flusso API/browser.


