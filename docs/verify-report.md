# Report di Verifica — MVP Calcetto

Data: 2026-12-03 · Fonti: `docs/spec.md`, `.clinerules/costituzione.md`

## 1. Esecuzione Test
`ng test --watch=false`: **43/43 passati**. Build di produzione `ng build` pulita (~82 kB transfer).

## 2. Audit Criteri di Accettazione
| Criterio | Esito | Copertura |
|---|---|---|
| Creazione partita con persistenza locale al reload | ✅ | `MatchService.createMatch` salva su localStorage; test "createMatch aggiunge la partita e la persiste" ricarica lo stato |
| 10 confermati → CONFERMATA | ✅ | scenario 1 test dominio |
| 11° giocatore → lista d'attesa #1 | ✅ | scenario 2 + test servizio |
| Ritiro confermato → #1 lista promosso, #2 diventa #1 | ✅ | scenari 3 e 9 (Caso A) |
| A_RISCHIO / CHIUSA rispettano soglie e bloccano modifiche | ✅ | scenari 10–12; `applyRsvp` throw (Caso D) + UI disabilitata |
| Una sola risposta per giocatore, modificabile finché aperta | ✅ | `applyRsvp` fa upsert; scenari 8–9 |
| Primo avvio senza identità → login simulato | ✅ | `authGuard` protegge le route e reindirizza a `/login`; il componente mostra i 14 giocatori |
| Identità persistita al reload e logout | ✅ | `AuthService` usa `calcetto.currentUser`; verifica automatica guard + flusso browser |
| Data precompilata del calendario | ✅ | `CalendarComponent` apre il mese della query `date` e seleziona il giorno |

Casi B (ritiro senza riserve), C (ritiro riserva), "Forse" non promuovibile, FIFO con tie-break, pending: tutti coperti (scenari 4, 5, 7, 7b, 13, 14).

## 3. Audit Scope
- Nessuna dipendenza esterna oltre il framework Angular: zero chiamate HTTP/HttpClient/axios nel codice sorgente.
- Nessuna autenticazione reale: il login simulato conserva solo l'id del giocatore selezionato in locale, senza password o backend.
- Quote, squadre e notifiche restano fuori perimetro.
- Dati solo su `localStorage` con seed di 14 amici e pulsante "Reset dati demo".

## 4. Discrepanze
Nessuna bloccante. Note:
- Il simulatore orario non è esposto nell'interfaccia; la simulazione resta disponibile nei test del servizio.
- La partita creata con data nel passato nasce CHIUSA come da specifica (comportamento voluto, segnalato in UI dal badge).
- Verifica browser completata su redirect iniziale, login persistente, logout, creazione partita con data precompilata e risposta `Ci sono`.
