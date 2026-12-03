# Specifica Funzionale — Gestione Partite di Calcetto

Versione: 2.0 · Data: 2026-12-03 · Fonte: `.clinerules/costituzione.md` + esiti interviste

## 1. Modello Concettuale

### Giocatore
| Attributo | Tipo | Note |
|---|---|---|
| id | string | identificativo stabile |
| nome | string | univoco nel gruppo, mostrato in UI |

Il gruppo è **fisso**: caricato da seed (14 giocatori) in PostgreSQL. Nell'MVP non si aggiungono giocatori al volo.

### Partita
| Attributo | Tipo | Note |
|---|---|---|
| id | string | generato alla creazione |
| data | string ISO (data) | giorno della partita |
| oraInizio | string "HH:mm" | ora di inizio |
| campo | string | nome/luogo del campo |
| postiRichiesti | number | default 10 (5vs5), > 0 |
| chiusuraRisposteOrePrima | number | default 2, configurabile per partita |
| sogliaRischioOrePrima | number | default 24, configurabile per partita |
| stato | MatchStatus | derivato, non persistito come verità |

### Risposta (Participation)
| Attributo | Tipo | Note |
|---|---|---|
| partitaId | string | |
| giocatoreId | string | **una sola risposta per giocatore per partita** |
| valore | "SI" \| "NO" \| "FORSE" | modificabile finché non CHIUSA |
| timestampRisposta | string ISO | definisce l'ordine FIFO |

## 2. Macchina a Stati della Partita

Stato calcolato a ogni rendering in funzione di `now` (clock iniettabile) e delle risposte:

| Stato | Condizione |
|---|---|
| `CHIUSA` | `now >= dataOraInizio - chiusuraRisposteOrePrima` (o partita già passata) |
| `A RISCHIO` | non CHIUSA, `now >= dataOraInizio - sogliaRischioOrePrima` e confermati < postiRichiesti |
| `CONFERMATA` | non CHIUSA, non A RISCHIO, confermati == postiRichiesti |
| `APERTA` | tutti gli altri casi |

Priorità di valutazione: CHIUSA > A RISCHIO > CONFERMATA > APERTA.

**Effetto di CHIUSA:** nessuna risposta o modifica è più consentita (UI bloccata; anche la logica di dominio rifiuta la modifica).

## 3. User Stories e Criteri di Accettazione

### US1 — Creazione partita
- **G** form aperto **W** si invia senza data/ora/campo **T** errore di validazione, nessuna partita creata.
- **G** form valido **W** si crea la partita **T** la partita appare in lista con stato `APERTA`, postiRichiesti default 10.
- **G** postiRichiesti ≤ 0 **T** errore di validazione.

### US2 — Risposta partecipazione
- **G** partita APERTA/CONFERMATA **W** il giocatore X risponde "Ci sono" ed è tra i primi N per timestamp **T** X è tra i confermati.
- **G** partita APERTA **W** il giocatore N+1 risponde "Ci sono" **T** entra in lista d'attesa in coda (FIFO per timestamp).
- **G** il giocatore risponde "Forse" **T** entra in lista d'attesa (ordine FIFO) ma **non** è conteggiato tra i confermati e non può essere promosso.
- **G** il giocatore cambia da "Non ci sono" a "Ci sono" **T** viene valutato per i posti in base al timestamp della nuova risposta; se i posti sono pieni va in coda alla lista d'attesa.
- **G** partita CHIUSA **T** nessuna azione di risposta/modifica è possibile.
- Il timestamp di risposta si aggiorna a ogni modifica del valore (la modifica "riparte" in coda, senza rubare posti a chi ha risposto prima).

### US3 — Dashboard stato partita
- Mostra: confermati (con nomi), lista d'attesa numerata in ordine FIFO (incluse le "Forse"), assenti ("Non ci sono"), chi non ha ancora risposto, posti mancanti = `postiRichiesti - confermati` (≥ 0).
- **G** 10 confermati su 10 **T** mancanti = 0, stato CONFERMATA.
- **G** 8 confermati su 10 a meno di 24h dall'inizio **T** stato A RISCHIO visibile.

### US4 — Ritiro e subentro automatico
- **Caso A:** si ritira un confermato, c'è almeno una riserva "Ci sono" → la prima riserva idonea (prima "Ci sono" in FIFO; le "Forse" non sono idonee) diventa confermata.
- **Caso B:** si ritira un confermato, nessuna riserva idonea → confermati diminuiscono, mancanti aumentano, stato ricalcolato.
- **Caso C:** si ritira una riserva → rimossa dalla lista d'attesa, confermati invariati.
- **Caso D:** tentativo di risposta/ritiro a risposte chiuse → bloccato (UI disabilitata + la logica di dominio rifiuta con errore).

## 4. Casi Limite (Edge Cases)
- **Concorrenza:** le modifiche a una partita e alle risposte sono transazionali; un vincolo univoco impedisce più risposte dello stesso giocatore alla stessa partita.
- **Cambio identità:** l'utente seleziona il proprio nome a ogni sessione; le risposte sono legate al `giocatoreId`, quindi cambiando identità si vede lo stato della partita dal punto di vista del nuovo giocatore.
- **Date nel passato:** alla creazione di una partita con data/ora già passata la partita nasce direttamente `CHIUSA` e non accetta risposte (consentito, ma segnalato in UI).
- **"Forse" che diventa "Ci sono":** rientra in coda secondo il nuovo timestamp.
- **Seed iniziale:** un database nuovo contiene il gruppo fisso di 14 giocatori e nessuna partita; i dati demo già presenti in `localStorage` non vengono importati automaticamente.

## 6. Evolutive (Change #1 — Accesso simulato, Calendario, Tema campo)

### US5 — Scelta giocatore (senza account individuale)
- **G** primo avvio **T** nessun utente selezionato; dopo aver superato il controllo del codice condiviso, l'utente sceglie il proprio nome dalla lista del gruppo.
- **G** utente selezionato **T** l'identità è persistita nel browser e resta valida al reload (nessuna password individuale).
- **T** è possibile "uscire" e cambiare identità.
- **T** le risposte restano legate al `playerId`: cambiare identità mostra lo stato dal punto di vista del nuovo giocatore.
- Il codice condiviso viene verificato dal backend, è configurato fuori dal repository e non è incluso nel bundle Angular. L'accesso è condiviso: non certifica l'identità personale e può essere usato da chiunque conosca il codice.

### US6 — Creazione partita tramite calendario
- **G** form "Nuova partita" **T** al posto dell'input data un **calendario mensile interattivo** (griglia 7 colonne, mese navigabile con frecce, mese corrente evidenziato).
- **T** clic su un giorno seleziona la data; i giorni del passato sono disabilitati.
- **T** ora, campo, posti e soglie restano campi del form; alla conferma la partita viene creata e persistita.

### US7 — Calendario con prenotazioni (vista mese + giorno)
- **G** vista calendario (home) **T** ogni giorno con almeno una partita mostra un **indicatore** (pallino/badge) con il numero di partite.
- **T** clic su un giorno con partite → vista del giorno con l'elenco delle partite di quel giorno (stato, confermati/mancanti).
- **T** clic su un giorno libero → proposta di creare una partita quel giorno (precompila il form).

### US8 — Tema grafico "campo da calcio"
- **T** CSS a tema: verde prato, linee bianche da campo (cerchio di centrocampo, porte), badge stato con colori coerenti; applicato a shell, card e calendario.

### Casi limite aggiuntivi
- **Codice invito:** codice errato o mancante non consente di leggere o modificare dati; il backend non restituisce il codice nei payload.
- **Identità scelta:** nessun dato sensibile; il playerId è un riferimento al giocatore del gruppo e non un account verificato.
- **Calendario:** mesi senza partite mostrano solo la griglia; il cambio mese non perde la selezione del giorno se il giorno esiste nel nuovo mese.

## 7. Decisioni dall'Intervista
1. Opzione "Forse" prevista; entra in lista d'attesa, non conta tra i confermati.
2. Soglia A RISCHIO: 24 ore prima (configurabile per partita).
3. Chiusura risposte: 2 ore prima (configurabile per partita).
4. Ritiro dopo chiusura: bloccato, nessun ritiro d'emergenza in MVP.
5. Gruppo amici statico da seed (14 amici); questa decisione è superata da Change #2, che non prevede reset dei dati dal client.

## 8. Evolutiva (Change #2 — PostgreSQL e Spring Boot)

### US9 — Persistenza e API
- **G** database PostgreSQL nuovo **T** il backend applica le migrazioni e carica i 14 giocatori iniziali.
- **G** API avviata senza la variabile segreta del codice condiviso **T** l'applicazione non parte in configurazione locale.
- **G** richiesta senza codice o con codice errato **T** le API protette rispondono `401` e non restituiscono dati.
- **G** codice valido **T** le API permettono di leggere giocatori/calendario, creare partite e registrare o modificare risposte.
- **G** due richieste concorrenti modificano le risposte della stessa partita **T** l'ordine FIFO è deterministico, ogni giocatore ha una sola risposta e la transazione mantiene dati coerenti.
- Le chiamate Angular non persistono partite o risposte in `localStorage`; il server è la fonte di verità. L'identità selezionata può restare nel browser.
- Errori di rete o API sono mostrati chiaramente nell'interfaccia; nessun fallback silenzioso ai dati demo.

### Decisioni Change #2
1. PostgreSQL locale tramite Docker Compose, nessun database cloud.
2. Backend Java Spring Boot, API REST; Angular usa il backend per tutte le operazioni dati.
3. Codice d'accesso condiviso lato server, fornito solo agli invitati; scelta del nome dopo il controllo, senza password individuali.
4. Gruppo statico di 14 giocatori iniziali. Database nuovo privo di partite/risposte; nessuna importazione automatica della demo `localStorage`.
