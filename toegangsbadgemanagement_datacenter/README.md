# Badgebeheer Datacenter (Angular 22)

Frontend-applicatie voor rolgebaseerd toegangsbadgebeheer in datacenters, gebouwd met Angular 22 en gekoppeld aan de Express 5 REST API in `../api`.

## Architectuurkeuzes

- **Angular 22 standaard:** standalone componenten, `ChangeDetectionStrategy.OnPush` en zoneless change detection zijn standaard ingeschakeld zonder extra boilerplate.
- **State en DI:** diensten en stores gebruiken `@Service()` en `inject()`, met `signal()` en `computed()` voor reactieve toestand. Alle store-updates zijn immutabel en gebeuren pas nadat de server geantwoord heeft.
- **Formulieren en validatie:** Signal Forms uit `@angular/forms/signals` (`form()`, `FormField`, `required()`, `email()`, `minLength()`, `maxLength()`, `validate()`), inclusief voorwaardelijke validatie via `when` en expliciet resetten via `.reset(...)`.
- **API-communicatie zonder RxJS:** alle requests lopen via de functies `api()`, `sendJson()` en `buildQuery()` in `src/app/services/api.ts` op basis van `fetch()` en `async/await`. Er is geen `rxjs`, `Observable`, `HttpClient` of `async`-pipe gebruikt.
- **Beveiliging:** authenticatie gebeurt uitsluitend via de `httpOnly`-cookie `token` (geen tokens in `localStorage`, `sessionStorage` of JS-variabelen). Bij uitloggen worden alle stores gewist en formulieren sturen uitsluitend whitelisted velden.
- **Locale en weergave:** `nl-BE` is geregistreerd in `src/app/app.config.ts` (`LOCALE_ID: 'nl-BE'`) zodat datums getoond worden als `dd/MM/yyyy HH:mm`.
- **Visuele stijl:** vormgegeven in de Securitas BE-stijl met een Coolors-kleurenpalet (`#031f30`, `#1e3a4c`, `#dd0031`, `#516675`, `#f4f6f8`) in `src/styles.css` zonder externe CSS- of icon-pakketten.

## Poorten, proxy en productie-opmerking

- **Frontend dev-server:** `http://localhost:4200`
- **Backend Express API:** `http://localhost:3000` (MySQL-databank `badgemanagement_api`, zie `../api/.env`)
- **Angular proxy (`src/proxy.conf.json`):** stuurt `/api/**` door naar `http://localhost:3000` met `"pathRewrite": { "^/api": "" }`. Hierdoor blijft alles voor de browser op `http://localhost:4200`, wordt de `httpOnly`-cookie (`sameSite: 'strict'`) automatisch meegestuurd zonder extra CORS-configuratie en botsen frontend-routes (zoals `/badgeowners`) niet met API-routes.
- **Losse productie-origins (zonder proxy):** zet in de Express API `cors({ origin: process.env.CORS_ORIGIN, credentials: true })` voor alle middleware en routes (nooit `origin: '*'`), en geef `credentials: 'include'` mee aan `fetch()`.

## Opstartinstructies

### 1. Backend starten (`../api`)

Zorg dat MySQL actief is en de databank `badgemanagement_api` aangemaakt is volgens `../api/database.sql`:

```powershell
cd ..\api
npm install
npm run seed
npm start
```

De API draait nu op `http://localhost:3000`.

### 2. Frontend starten (`toegangsbadgemanagement_datacenter`)

```powershell
cd ..\toegangsbadgemanagement_datacenter
npm install
ng serve
```

Open daarna `http://localhost:4200` in de browser.

### Productiebuild controleren

```powershell
ng build
```

## Testaccounts (`npm run seed`)

- **Superadmin:** `superadmin@badgemanagement.be` / `SuperAdmin123!`
- **NOC-admin:** `noc@badgemanagement.be` / `NocAdmin123!`
- **Security:** `security@badgemanagement.be` / `Security123!`
- **Client (Company 1, CloudCore NV):** `clienta@cloudcore.be` / `ClientA123!`
- **Client (Company 2, DataShield BV):** `clientb@datashield.be` / `ClientB123!`
- **Badgeowner (Jan Peeters, `BADGE-1001`, toegang tot `SR-A1`):** `badgeowner@cloudcore.be` / `BadgeOwner123!`

## Handmatige testlijst per rol

### Superadmin
- [ ] Log in en controleer dat alle navigatie-items zichtbaar zijn (`Dashboard`, `Badgeowners`, `Clients`, `Locaties`, `Access-check`, `Incidenten`, `Profiel`).
- [ ] Ga naar `/locations` en maak achtereenvolgens een company, datacenter, zaal en serverruimte aan.
- [ ] Probeer een company, datacenter of zaal te verwijderen die nog in gebruik is: de melding `"Kan niet verwijderen: nog in gebruik"` (`409`) verschijnt.

### NOC-admin
- [ ] Ga naar `/clients` en maak een nieuwe client aan.
- [ ] Probeer opnieuw een client aan te maken met hetzelfde e-mailadres: de serverfout (`409`) verschijnt.
- [ ] Deactiveer de testclient en controleer dat `Actief` op `Nee` komt te staan.
- [ ] Open een badgeowner op `/badgeowners/:id`, wijzig de status naar `Geblokkeerd` en controleer dat de statuslabel naar `Geblokkeerd` springt.
- [ ] Open `/incidents` en handel een openstaand incident af (`Afhandelen` / `Heropenen`).

### Security
- [ ] Log in als Security en controleer dat `Badgeowners`, `Locaties`, `Access-check` en `Incidenten` zichtbaar zijn, en `Clients` niet.
- [ ] Open `/badgeowners` en `/badgeowners/:id`: er zijn GEEN knoppen voor `Nieuwe badgeowner`, `Bewerken`, `Status opslaan` of `Verwijderen`. Toegangsrechten tonen enkel een read-only lijst.
- [ ] Open `/access-check` en controleer `BADGE-1001` op `SR-A1` (`Toegang toegestaan`) en op een ander lokaal (`Toegang geweigerd`).
- [ ] Meld een incident via `/incidents` of onderaan `/badgeowners/:id`, en controleer dat Security geen knoppen `Afhandelen` of `Heropenen` ziet.
- [ ] Navigeer manueel in de adresbalk naar `/clients` of `/badgeowners/new`: je wordt teruggestuurd naar `/dashboard`.

### ClientA
- [ ] Log in als `clienta@cloudcore.be` en open `/badgeowners`: kolom `Company` en de company-filter zijn verborgen.
- [ ] Maak op `/badgeowners/new` zowel een langdurige als een tijdelijke badgeowner aan. Controleer dat een tijdelijke badge zonder einddatum of met een einddatum voor de startdatum geweigerd wordt.
- [ ] Wijs op `/badgeowners/:id` enkel serverruimtes van CloudCore NV toe en klik op `Toegang opslaan`.
- [ ] Navigeer manueel naar het ID van een badgeowner van company B (DataShield BV): de melding `"Badgeowner niet gevonden"` (`404`) verschijnt.

### Badgeowner
- [ ] Log in als `badgeowner@cloudcore.be`: enkel `Dashboard` en `Profiel` zijn zichtbaar, inclusief status en geldigheid van `BADGE-1001`.
- [ ] Open `/profile`, pas je voornaam, achternaam, telefoonnummer of e-mailadres aan onder `Mijn gegevens` en controleer `"Gegevens bijgewerkt"`.
- [ ] Wijzig je wachtwoord onder `Wachtwoord wijzigen` (test ook ongelijke wachtwoorden en een fout huidig wachtwoord) en log daarna opnieuw in met het nieuwe wachtwoord.
- [ ] Navigeer manueel in de adresbalk naar `/badgeowners`, `/access-check` of `/incidents`: je wordt teruggestuurd naar `/dashboard`.

### Sessie, uitloggen en vernieuwen
- [ ] Log uit en log meteen opnieuw in met een andere rol: controleer dat er geen gegevens van de vorige gebruiker zichtbaar zijn.
- [ ] Druk op **F5** op een beveiligde pagina (bv. `/badgeowners` of `/profile`): je blijft ingelogd doordat de `httpOnly`-cookie opnieuw wordt geverifieerd via `/api/me`.

## Mappenstructuur (`src/app/`)

- `components/`: `access-editor`, `badgeowner-form`, `badgeowner-list`, `status-label`
- `guards/`: `auth-guard.ts`, `role-guard.ts`
- `models/`: `access.ts`, `badgeowner.ts`, `client.ts`, `company.ts`, `incident.ts`, `location.ts`, `role.ts`, `user.ts`
- `pages/`: `access-check`, `badgeowner-detail`, `badgeowner-new`, `badgeowners`, `clients`, `dashboard`, `incidents`, `locations`, `login`, `profile`
- `services/`: `api.ts`, `auth.ts`, `badgeowner-store.ts`, `client-store.ts`, `incident-store.ts`, `location-store.ts`
- `utils/`: `date.ts`
