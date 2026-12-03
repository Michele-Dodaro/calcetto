# Modello per lo spec driven development con Cline

Un repo di partenza per costruire applicazioni con Cline seguendo lo spec driven development (SDD): prima si scrive cosa deve fare l'app, poi come costruirla, poi i compiti, e solo alla fine il codice.

Il progetto di esempio è una web app full-stack per **organizzare partite di calcetto** tra un gruppo fisso di amici: Angular, API Java Spring Boot e PostgreSQL.

## Cosa c'è dentro

```
.clinerules/
  costituzione.md      regole del progetto, sempre attive
  angular.md           convenzioni Angular del progetto, sempre attive
  skills/              le fasi del metodo, da richiamare con /
    sdd-interview/SKILL.md
    sdd-specify/SKILL.md
    sdd-plan/SKILL.md
    sdd-tasks/SKILL.md
    sdd-implement/SKILL.md
    sdd-verify/SKILL.md
    sdd-change/SKILL.md
docs/                  documenti prodotti dalle skill SDD
specs/                 precedente cartella dei documenti SDD
.clineignore           cartelle che Cline non deve leggere
.nvmrc                versione di Node consigliata
compose.yaml          PostgreSQL locale
backend/              API Spring Boot e migrazioni Flyway
frontend/             app Angular
```

### Avvio locale dell'app Calcetto

1. Copia `.env.example` in `.env`; cambia la password locale di PostgreSQL se necessario. Il database viene inizializzato con i 14 giocatori, senza importare partite o risposte della vecchia demo.
2. Avvia PostgreSQL dalla root del repository:
   ```powershell
   docker compose up -d postgres
   ```
3. Avvia il backend in un terminale PowerShell; imposta un codice d'accesso privato al posto del valore d'esempio:
   ```powershell
   $env:GROUP_ACCESS_CODE = "scegli-un-codice-condiviso"
   Set-Location backend
   .\mvnw.cmd spring-boot:run
   ```
   Il backend usa `localhost:5433`, database/utente `calcetto` e password `calcetto-local-only` per impostazione predefinita. La porta 5433 evita conflitti con altri PostgreSQL sulla 5432. Se cambi questi valori in `.env`, imposta anche `DB_URL`, `DB_USERNAME` e `DB_PASSWORD` nell'ambiente del backend.
4. In un secondo terminale:
   ```powershell
   Set-Location frontend
   npm ci
   npm start
   ```
5. Apri http://localhost:4200, inserisci il codice condiviso e scegli il tuo nome. Le partite e le risposte sono salvate in PostgreSQL; solo codice e giocatore selezionato restano nel browser.

### Pubblicazione: Neon, Render e Vercel

Questi passaggi creano un'app pubblica: Neon ospita il database, Render il backend Java e Vercel il frontend. Controlla prima limiti e costi dei piani scelti. Sono necessari account sui tre servizi e un repository Git accessibile a Render e Vercel.

1. **Repository.** Carica questa cartella `calcetto` in un repository Git dedicato; non caricare la cartella utente che la contiene. Controlla i file prima del commit: `.env`, password e token non devono essere pubblicati. Su questo computer la root Git rilevata è la cartella utente: non fare `git add .` da lì. Se crei un nuovo repository, inizializzalo dentro `calcetto`.
2. **Neon.** Crea un progetto e un database. In **Connect**, recupera l'host pooled, l'host direct (senza `-pooler`), il nome del database, l'utente e la password. Non inserire le credenziali nel codice o in chat. Per un database nuovo, Flyway creerà le tabelle e inserirà i giocatori iniziali: i dati locali non vengono trasferiti automaticamente.
3. **Render.** Crea un **Web Service** collegato al repository, imposta la root directory su `backend`, il runtime su **Docker** e scegli il piano. Configura queste variabili d'ambiente nel pannello Render:

   | Variabile | Valore |
   | --- | --- |
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `DB_URL` | `jdbc:postgresql://HOST_POOLED/NOME_DATABASE?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory` |
   | `FLYWAY_DB_URL` | `jdbc:postgresql://HOST_DIRECT/NOME_DATABASE?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory` |
   | `DB_USERNAME` | Utente Neon |
   | `DB_PASSWORD` | Password Neon |
   | `GROUP_ACCESS_CODE` | Un codice privato scelto da te e condiviso con il gruppo |
   | `CORS_ALLOWED_ORIGIN` | URL HTTPS del frontend Vercel, senza `/` finale; inizialmente usa l'URL Vercel previsto oppure un segnaposto HTTPS e aggiornalo dopo il punto 4 |

   Sostituisci `HOST_POOLED`, `HOST_DIRECT` e `NOME_DATABASE` con i valori Neon; non inserire utente o password negli URL JDBC. Flyway usa la connessione direct, mentre l'app usa quella pooled. Avvia il deploy e attendi che Render indichi che il servizio è attivo. Annota il suo URL HTTPS, senza `/` finale.
4. **Vercel.** Importa lo stesso repository, imposta la root directory su `frontend` e aggiungi la variabile **`API_ORIGIN`** con l'URL HTTPS Render, per esempio `https://nome-servizio.onrender.com`, senza percorso né `/` finale. Impostala per l'ambiente Production prima del deploy. Il file `frontend/vercel.json` configura build, cartella di output e routing Angular. Se Vercel chiede la versione Node, usa una versione compatibile con Angular 22 (vedi sotto).
5. **Collega e verifica.** In Render aggiorna `CORS_ALLOWED_ORIGIN` con l'URL di produzione effettivo di Vercel, per esempio `https://nome-progetto.vercel.app`, e attendi il riavvio. Apri il sito Vercel, inserisci il codice di gruppo, seleziona un giocatore, prova a creare una partita e verifica che sia ancora presente dopo un aggiornamento della pagina. Prova anche a ricaricare direttamente una pagina interna.

`API_ORIGIN` è pubblico perché incluso nel frontend: non inserirvi segreti. Se cambia, aggiorna la variabile su Vercel e fai un nuovo deploy. Se cambia il dominio del frontend, aggiorna `CORS_ALLOWED_ORIGIN` su Render. Il CORS è configurato per un solo dominio: i diversi URL di anteprima Vercel non funzionano automaticamente. I piani gratuiti possono sospendere i servizi inattivi e causare un'attesa al primo accesso. Il codice di gruppo è una protezione condivisa, non account individuali.

## Riusare il metodo SDD per un nuovo progetto

Questa sezione riguarda la creazione di un nuovo progetto a partire dal template; per avviare l'app Calcetto già presente, segui la sezione "Avvio locale dell'app Calcetto".

### 1. Controlla Node
```bash
node -v
```
Angular 22 richiede Node **22.22.3 o successivo**, **24.15.0 o successivo**, oppure **26**. Se usi nvm, nella cartella del repo basta `nvm use`.

### 2. Clona il repo e aprilo in VS Code
```bash
git clone <url-del-repo> calcetto
cd calcetto
code .
```

### 3. Completa il flusso SDD prima del codice

Avvia `/sdd-interview` e prosegui con `/sdd-specify`, `/sdd-plan` e `/sdd-tasks`. Crea l'app solo dopo aver completato queste fasi, secondo il piano e i compiti approvati. Se il piano prevede `frontend/`, un esempio di creazione è:
```bash
npx -y @angular/cli@22 new calcetto --directory frontend --skip-git --style css --routing --ssr=false --zoneless --ai-config none
```
Cosa significano le opzioni:
- `--directory frontend`: crea l'app nella sottocartella `frontend/` (in futuro potrai aggiungere accanto una cartella `backend/`)
- `--skip-git`: il repo git esiste già, non serve crearne un altro dentro
- `--style css`, `--routing`: CSS semplice e rotte attive
- `--ssr=false`: niente rendering lato server, non serve per l'MVP
- `--zoneless`: rilevamento delle modifiche basato sui signals (è già il default)
- `--ai-config none`: niente file di regole per altri strumenti AI, le regole sono già in `.clinerules/`

Controlla che parta:
```bash
cd frontend
npx ng serve
```
Apri http://localhost:4200, poi ferma il server con `Ctrl+C` e torna alla radice (`cd ..`).

### 4. Controlla Cline
1. Apri Cline e verifica che risponda (provider e modello come configurati a lezione).
2. Clicca l'icona della bilancia sotto la chat (accanto al nome del modello):
   - nella scheda **Rules**, tra le Workspace Rules, ci sono `angular.md` e `costituzione.md`, attive;
   - nella scheda **Skills**, tra le Workspace Skills, ci sono le sette skill `sdd-...`, attive.
3. Nella chat scrivi `/sdd`: devono comparire le sette skill. Se non compaiono, chiudi e riapri VS Code.

## Il flusso

| Passo | Comando | Produce | Tu fai |
|---|---|---|---|
| 1 | `/sdd-interview` | decisioni sui requisiti | rispondi alle domande e confermi il riepilogo |
| 2 | `/sdd-specify` | `docs/spec.md` | rileggi e approvi la specifica |
| 3 | `/sdd-plan` | `docs/plan.md` | rileggi le scelte tecniche |
| 4 | `/sdd-tasks` | `docs/tasks.md` | controlli i compiti |
| 5 | `/sdd-implement` | codice e task aggiornati | verifichi il risultato |
| 6 | `/sdd-verify` | report di verifica | valuti eventuali discrepanze |
| * | `/sdd-change` | spec, piano e compiti aggiornati | valuti la modifica |

Consigli:
- Conserva le decisioni dell'intervista per usarle nella specifica.
- Ripeti `/sdd-implement` finché tutti i compiti sono spuntati.
- Fai un commit dopo ogni compito: se qualcosa va storto, torni indietro facilmente.
- Se vuoi cambiare qualcosa che è già nella specifica, usa `/sdd-change`: prima cambia la spec, poi il codice.

## Riusare il motore per un altro progetto

1. Copia in un repo nuovo `.clinerules/`, `.clineignore` e `.nvmrc`.
2. Adatta `.clinerules/costituzione.md`, `.clinerules/angular.md` e le skill al nuovo dominio e ai suoi vincoli.
3. Parti da `/sdd-interview`.

## Nota sul formato delle cartelle di Cline

Le fasi del metodo sono **skill** (una cartella con un file `SKILL.md`), non workflow: Cline ha deprecato i workflow in favore delle skill, che seguono uno standard aperto usato anche da altri assistenti. Ogni skill si richiama con `/nome-skill`; il prefisso `sdd-` le tiene raggruppate ed evita conflitti con i comandi di Cline.

Le versioni più recenti di Cline usano anche una cartella `.cline/` (con `rules/`, `skills/`...). Questo repo usa `.clinerules/`, che Cline continua a leggere. Se in futuro serve, basta spostare il contenuto in `.cline/rules/` e `.cline/skills/`.
