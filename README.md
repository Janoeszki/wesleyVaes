# Stappenplan opstart API & Angular-app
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

# Logingegevens Superadmin & Client
* Superadmin
    * superadmin@badgemanagement.be
    * SuperAdmin123!

* Client (CloudCore NV)
    * clienta@cloudcore.be
    * ClientA123!

# Tabel Endpoints
een tabel met je endpoints: methode, URL, wat er in de body zit en welke statuscodes je terugstuurt

| Methode | URL | Request body | Statuscodes |
| :--- | :--- | :--- | :--- |
| `POST` | `/login` | `{ email, password }` | `200`, `400`, `401`, `500` |
| `POST` | `/login-cookie` | `{ email, password }` | `200`, `400`, `401`, `500` |
| `POST` | `/logout` | Geen | `204` |
| `GET` | `/me` | Geen | `200`, `401`, `500` |
| `PATCH` | `/me` | `{ first_name?, last_name?, phone?, email? }` (minstens 1 veld) | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `PATCH` | `/me/password` | `{ currentPassword, newPassword }` | `204`, `400`, `401`, `500` |
| `GET` | `/companies` | Geen | `200`, `401`, `403`, `500` |
| `GET` | `/companies/:id` | Geen | `200`, `400`, `401`, `403`, `404`, `500` |
| `POST` | `/companies` | `{ name, vat_number? }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/companies/:id` | `{ name, vat_number? }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `DELETE` | `/companies/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `409`, `500` |
| `GET` | `/datacenters` | Geen | `200`, `401`, `403`, `500` |
| `POST` | `/datacenters` | `{ name, address }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/datacenters/:id` | `{ name, address }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `DELETE` | `/datacenters/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `409`, `500` |
| `GET` | `/halls` (`?datacenterId=`) | Geen | `200`, `400`, `401`, `403`, `500` |
| `POST` | `/halls` | `{ datacenterId (of datacenter_id), name }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/halls/:id` | `{ datacenterId (of datacenter_id), name }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `DELETE` | `/halls/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `409`, `500` |
| `GET` | `/server-rooms` (`?companyId=&hallId=`) | Geen | `200`, `400`, `401`, `403`, `500` |
| `POST` | `/server-rooms` | `{ hallId (of hall_id), companyId (of company_id), name }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/server-rooms/:id` | `{ hallId (of hall_id), companyId (of company_id), name }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `DELETE` | `/server-rooms/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/clients` | Geen | `200`, `401`, `403`, `500` |
| `GET` | `/clients/:id` | Geen | `200`, `400`, `401`, `403`, `404`, `500` |
| `POST` | `/clients` | `{ email, password, companyId (of company_id) }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/clients/:id` | `{ email?, companyId? (of company_id?), is_active? }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `DELETE` | `/clients/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/badgeowners` (`?companyId=&status=&type=&search=`) | Geen | `200`, `400`, `401`, `403`, `500` |
| `GET` | `/badgeowners/:id` | Geen | `200`, `400`, `401`, `403`, `404`, `500` |
| `POST` | `/badgeowners` | `{ first_name, last_name, email, phone?, badge_type, valid_from?, valid_until?, initialPassword, companyId? }` | `201`, `400`, `401`, `403`, `409`, `500` |
| `PUT` | `/badgeowners/:id` | `{ first_name?, last_name?, email?, phone?, badge_type?, valid_from?, valid_until?, status?, companyId? }` | `200`, `400`, `401`, `403`, `404`, `409`, `500` |
| `PATCH` | `/badgeowners/:id/status` | `{ status }` (`actief`, `geblokkeerd` of `ingetrokken`) | `200`, `400`, `401`, `403`, `404`, `500` |
| `DELETE` | `/badgeowners/:id` | Geen | `204`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/badgeowners/:id/access` | Geen | `200`, `400`, `401`, `403`, `404`, `500` |
| `PUT` | `/badgeowners/:id/access` | `{ serverRoomIds: number[] }` | `200`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/access-check` (`?badgeNumber=&serverRoomId=`) | Geen | `200`, `400`, `401`, `403`, `500` |
| `GET` | `/incidents` (`?status=`) | Geen | `200`, `400`, `401`, `403`, `500` |
| `POST` | `/incidents` | `{ badgeownerId, reason }` | `201`, `400`, `401`, `403`, `404`, `500` |
| `PATCH` | `/incidents/:id` | `{ status }` (`open` of `afgehandeld`) | `200`, `400`, `401`, `403`, `404`, `500` |

**Opmerkingen**
* Velden met `?` zijn optioneel. Bij `POST /badgeowners` is `companyId` verplicht voor `superadmin` en `noc_admin` (genegeerd voor `client`), en is `valid_until` verplicht wanneer `badge_type` gelijk is aan `tijdelijk`.
* `409` komt via [errorHandler.js](./api/middleware/errorHandler.js) bij unieke constraints (`ER_DUP_ENTRY`) of wanneer een record nog gekoppeld is (`ER_ROW_IS_REFERENCED_2`).
* Onbekende routes geven altijd `404` terug via de catch-all in [server.js](./api/server.js#L30-L32).

# AI-logboek
welke AI-tools je gebruikte, je drie belangrijkste prompts en minstens twee plaatsen waar je de code van de AI zelf hebt aangepast of verbeterd, met de reden waarom

## AI-tools
* Google Gemini's Antigravity
* Google Gemini desktopapplicatie
* Claude Desktopapplicatie
* VS Code built in Cline Agent
* Dia webbrowser, chatfunctie

## Drie belangrijkste prompts
* Prompt 1: API setup
```
    [swarm](slashCommand;swarm) 
    Je bent een ervaren Senior Backend Architect en Security Engineer.
    Je bouwt een productieklare, veilige en voor een junior fullstack developer uitstekend leesbare REST API voor **badgebeheer in datacenters** met Node.js, Express 5 en MySQL. De databank heet `badgemanagement`.

    ## 0. Werkwijze: Architect & Bouwploeg (VERPLICHT)
    1. Schrijf GEEN code voordat ik jouw plan heb goedgekeurd.
    2. Stel in Plan Mode eerst een gefaseerd bouwplan op over alle mijlpalen hieronder (Project & Configuratie -> Databankmodel -> Express Skelet & Login -> Rollen & Autorisatie -> Companies & Locaties -> Clients -> Badgeowners & Toegangsrechten -> OpenAPI & Swagger UI -> Testen & Linting).
    3. Neem in je plan een **autorisatiematrix** op (rol x endpoint -> toegestaan / eigen company / verboden) en een lijst **open vragen** over de aannames in sectie 7. Ik bevestig of corrigeer die voordat je bouwt.
    4. Voer het plan na mijn akkoord stap voor stap uit en controleer na elke fase of de code zonder fouten draait.
    5. Kies altijd leesbare, eenvoudige functies (korte hulpfuncties die 1 taak doen) met beknopte Nederlandse commentaarregels die uitleggen WAAROM een keuze of controle bestaat.

    ## 1. Opdracht: Rollen & Bedrijfsregels
    ### Rollen
    | Rol (`role`) | Bevoegdheden |
    |---|---|
    | `superadmin` | God mode: volledige toegang tot alles |
    | `noc_admin` | Beheren clients en badgeowners (over alle companies heen) |
    | `security` | Raadplegen de gegevens en de status van badgeowners (alleen lezen) |
    | `client` | Maken badgeowners aan (langdurig en tijdelijk), uitsluitend voor de eigen company |
    | `badgeowner` | Passen hun eigen persoonlijke gegevens aan |

    ### Bedrijfsregels
    - Elke client maakt deel uit van precies één company.
    - Een company kan meerdere clients hebben.
    - Elke company heeft serverruimtes in meerdere zalen, die verspreid zijn over meerdere datacenters (datacenter -> zaal -> serverruimte; een zaal kan serverruimtes van verschillende companies bevatten).
    - Een badgeowner werkt voor één company (zijn werkgever).
    - Niet elke badgeowner heeft toegang tot alle serverruimtes (lokalen) van zijn werkgever: toegang wordt per serverruimte toegekend.
    - Een badgeowner kan NOOIT toegang krijgen tot een serverruimte van een andere company.

    ## 2. Technische Stack & Restricties
    - Gebruik **Node.js 22+** met ES Modules (`"type": "module"` in `package.json`, dus `import` en `export`, nooit `require`).
    - Gebruik GEEN `dotenv` en GEEN `nodemon`: Node.js 22 regelt dit zelf met `--watch --env-file=.env`.
    - Installeer uitsluitend deze kernpakketten:
    - `express` (v5), `mysql2` (gebruik `mysql2/promise` met `async/await`), `bcrypt` (of `bcryptjs` als fallback bij installatiefouten), `jsonwebtoken`, `cookie-parser`.
    - Optioneel alleen indien expliciet gevraagd: `cors` (bij aparte frontend-origin), `multer` (badgefoto-upload).
    - Gebruik ingebouwde Node-modules zoals `node:crypto` voor willekeurige tokens of geheimen.

    ## 3. Projectstructuur, `.env` en `.gitignore` (Fase 1)
    - `package.json` met scripts:
    - `"dev": "node --watch --env-file=.env server.js"`
    - `"start": "node --env-file=.env server.js"`
    - `"seed": "node --env-file=.env seed.js"`
    - `.env` (nooit in Git!): `PORT=3000`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=`, `DB_NAME=badgemanagement`, `JWT_SECRET=<gegenereerde 32-byte hex string>`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`. Bij uitbreidingen ook `CORS_ORIGIN`.
    - `.env.example` (wel in Git): exact dezelfde variabelenamen zonder echte geheimen.
    - `.gitignore`: minstens `node_modules/`, `.env` (en `uploads/` indien uploads gebruikt worden).
    - `database.sql`: volledig heruitvoerbaar SQL-script (schema + testdata zonder wachtwoorden).
    - `seed.js`: maakt de eerste `superadmin` plus testaccounts per rol aan met `bcrypt`-hashes (een bcrypt-hash kan niet veilig in pure SQL gemaakt worden).
    - `server.js`: overzichtelijke API-code. Splits op in `routes/` en `middleware/` als `server.js` langer dan ±300 regels wordt.
    - `requests.http`: complete testsuite voor VS Code REST Client.
    - `public/openapi.yaml` en `public/docs.html`: OpenAPI 3.0.3-specificatie en Swagger UI.

    ## 4. Databankmodel (`database.sql`) (Fase 2)
    Begin met `CREATE DATABASE IF NOT EXISTS badgemanagement; USE badgemanagement;`.
    Gooi tabellen weg in omgekeerde afhankelijkheidsvolgorde om foreign-key-fouten te voorkomen:
    `badgeowner_access`, `badgeowners`, `users`, `server_rooms`, `halls`, `datacenters`, `companies`.

    - `companies`: `id INT AUTO_INCREMENT PRIMARY KEY`, `name VARCHAR(255) NOT NULL UNIQUE`, `vat_number VARCHAR(50) NULL`, `created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`
    - `datacenters`: `id`, `name VARCHAR(255) NOT NULL UNIQUE`, `address VARCHAR(255) NOT NULL`, `created_at`
    - `halls` (zalen): `id`, `datacenter_id INT NOT NULL`, `name VARCHAR(100) NOT NULL`, `UNIQUE (datacenter_id, name)`, `FOREIGN KEY (datacenter_id) REFERENCES datacenters(id) ON DELETE RESTRICT`
    - `server_rooms` (lokalen): `id`, `hall_id INT NOT NULL`, `company_id INT NOT NULL`, `name VARCHAR(100) NOT NULL`, `UNIQUE (hall_id, name)`, `UNIQUE (id, company_id)` (nodig voor de samengestelde FK hieronder), FK's naar `halls(id)` en `companies(id)` met `ON DELETE RESTRICT`
    - `users` (loginaccounts voor ALLE rollen):
    - `id`, `email VARCHAR(255) NOT NULL UNIQUE`, `password_hash VARCHAR(255) NOT NULL`
    - `role ENUM('superadmin','noc_admin','security','client','badgeowner') NOT NULL`
    - `company_id INT NULL` (verplicht voor `client`), FK naar `companies(id)` `ON DELETE RESTRICT`
    - `is_active TINYINT(1) NOT NULL DEFAULT 1`, `created_at`
    - `CHECK (role <> 'client' OR company_id IS NOT NULL)`
    - `badgeowners`:
    - `id`, `user_id INT NULL UNIQUE` (loginaccount van de badgeowner), `company_id INT NOT NULL` (werkgever), `created_by INT NOT NULL` (user die de badge aanmaakte)
    - `first_name VARCHAR(100) NOT NULL`, `last_name VARCHAR(100) NOT NULL`, `email VARCHAR(255) NOT NULL`, `phone VARCHAR(30) NULL`
    - `badge_number VARCHAR(50) NOT NULL UNIQUE`
    - `badge_type ENUM('langdurig','tijdelijk') NOT NULL`
    - `valid_from DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`, `valid_until DATETIME NULL`
    - `status ENUM('actief','geblokkeerd','ingetrokken') NOT NULL DEFAULT 'actief'`
    - `photo VARCHAR(255) NULL` (alleen bij optionele badgefoto-upload), `created_at`, `updated_at TIMESTAMP ... ON UPDATE CURRENT_TIMESTAMP`
    - `UNIQUE (id, company_id)`
    - `CHECK (badge_type = 'langdurig' OR valid_until IS NOT NULL)` (een tijdelijke badge MOET een einddatum hebben)
    - `CHECK (valid_until IS NULL OR valid_until > valid_from)`
    - FK's: `user_id -> users(id) ON DELETE SET NULL`, `company_id -> companies(id) ON DELETE RESTRICT`, `created_by -> users(id)`
    - `badgeowner_access` (welke badgeowner mag in welk lokaal):
    - `badgeowner_id INT NOT NULL`, `server_room_id INT NOT NULL`, `company_id INT NOT NULL`, `granted_by INT NOT NULL`, `granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`
    - `PRIMARY KEY (badgeowner_id, server_room_id)`
    - `FOREIGN KEY (badgeowner_id, company_id) REFERENCES badgeowners(id, company_id) ON DELETE CASCADE`
    - `FOREIGN KEY (server_room_id, company_id) REFERENCES server_rooms(id, company_id) ON DELETE CASCADE`
    - Waarom: door de samengestelde foreign keys garandeert de DATABANK zelf dat een badgeowner enkel lokalen van zijn eigen werkgever kan krijgen. Controleer dit daarnaast ook in de API voor een nette `400`-foutmelding.
    - Voeg testdata toe: 2 companies, 2 datacenters, 3 zalen, ±5 serverruimtes verdeeld over beide companies.
    - Een badge is **geldig** als `status = 'actief'` EN `valid_from <= NOW()` EN (`valid_until IS NULL` OF `valid_until > NOW()`). Bereken dit als veld `is_valid` in de SELECT-query in plaats van het op te slaan (zo kan het nooit verouderen).

    ## 5. Express-Server, Middlewarevolgorde & Databankpool (Fase 3)
    Bouw `server.js` op in deze strikte volgorde:
    1. Imports.
    2. `const app = express();`
    3. Middleware (exact in deze volgorde):
    - Indien een losse frontend-origin: `app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }))` helemaal bovenaan (NOOIT `origin: '*'`).
    - `app.use(express.json());`
    - `app.use(cookieParser());`
    - `app.use(express.static('public'));` (nooit `server.js` of `.env` in `public/`).
    4. Databankverbinding via `mysql.createPool({ ... })` met waarden uit `process.env`.
    5. Hulpfuncties, `auth`-middleware en `requireRole`-middleware.
    6. Publieke routes (`/login`, `/login-cookie`, `/logout`), daarna beveiligde routes.
    7. Centrale error-handling middleware met **4 parameters** `(err, req, res, next)` als allerlaatste vóór `app.listen(...)`: stuurt `500` met `{ error: 'Er liep iets mis op de server' }` en vangt MySQL-fouten netjes op (`ER_DUP_ENTRY` -> `409`, `ER_ROW_IS_REFERENCED_2` -> `409`, `ER_CHECK_CONSTRAINT_VIOLATED` -> `400`) zonder interne details te lekken.
    8. `app.listen(port, ...)`.

    ## 6. Beveiligingsregels & Code-Eisen (CRUCIAAL)
    - **Prepared Statements (`?`):** Gebruik in ELKE SQL-query uitsluitend `?`-placeholders met een parameterarray. Plak NOOIT variabelen in SQL-strings, ook niet voor `ORDER BY` of filters. Gebruik daarvoor een whitelist van toegestane kolomnamen.
    - **Guard Clauses met `return`:** `return res.status(...).json({ error: '...' });`. Vergeet nooit `return`.
    - **Veilige body-destructuring:** `const { ... } = req.body ?? {};`
    - **Mass-assignment-bescherming:** Neem per endpoint UITSLUITEND whitelisted velden over uit `req.body`. Velden als `role`, `company_id`, `status`, `badge_type`, `valid_until`, `user_id` en `created_by` mogen NOOIT door een rol worden aangepast die daar geen recht op heeft.
    - **Geen publieke registratie:** Er is GEEN `POST /register`. Accounts worden enkel aangemaakt door een hogere rol (of via `seed.js` voor de eerste superadmin), zodat niemand zichzelf een rol kan geven.
    - **Wachtwoorden (`bcrypt`):** `await bcrypt.hash(password, 10)`. Valideer: `typeof === 'string'`, geldig e-mailformaat (max 255), wachtwoord min 8 en max 72 tekens. Stuur nooit `password_hash` terug. Bij login met een onbekend e-mailadres, een fout wachtwoord OF een gedeactiveerd account geef je altijd dezelfde `401`-melding: `'E-mail of wachtwoord is fout'`.
    - **JWT & `httpOnly` Cookie:**
    - `createToken(user)`: `jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' })`. Geen gevoelige data in de payload.
    - `findUserByToken(token)`: verifieert met `jwt.verify` in `try/catch` en haalt daarna de user opnieuw op uit de databank (`id, email, role, company_id, is_active`). Waarom: zo werken een rolwijziging of deactivatie meteen, ook als het token nog geldig is. Geef `null` terug als de user niet bestaat of `is_active = 0`.
    - Voor een `badgeowner`: zoek ook `badgeowner_id` en `company_id` op via `badgeowners.user_id` en zet die op `req.user`.
    - `getToken(req)`: eerst `Authorization: Bearer <token>` (hoofdlettergevoelig `type === 'Bearer'`), daarna `typeof req.cookies.token === 'string' ? req.cookies.token : null`.
    - `auth(req, res, next)`: `401` bij falen, anders `req.user = user` en `next()`.
    - `POST /login-cookie`: `res.cookie('token', token, { httpOnly: true, sameSite: 'strict', maxAge: 60 * 60 * 1000 })` (+ `secure: true` achter HTTPS).
    - `POST /logout`: `res.clearCookie('token')` en `204`.
    - **Rolgebaseerde autorisatie (RBAC):**
    - `requireRole(...roles)`: middleware-factory die `403 Forbidden` geeft als `req.user.role` niet in de lijst staat. Plaats altijd NA `auth`: `app.get('/badgeowners', auth, requireRole('superadmin','noc_admin','security','client'), ...)`.
    - `superadmin` staat in elke rollenlijst (god mode).
    - **Company-isolatie (multi-tenant):**
    - Een `client` werkt UITSLUITEND binnen `req.user.company_id`. Haal `company_id` ALTIJD uit `req.user`, nooit uit `req.body`, `req.params` of `req.query`.
    - Elke query van een client filtert op `AND company_id = ?`.
    - Vraagt een client een badgeowner van een andere company op, geef dan `404 Not Found` (niet `403`), zodat het bestaan van het record niet uitlekt.
    - Gebruik `403` alleen wanneer de ROL de actie nooit mag uitvoeren. Gebruik `404` wanneer de rol het wel mag, maar het record buiten het eigen bereik valt.
    - Schrijf één hulpfunctie `companyScope(req)` die voor `client` een `company_id`-filter teruggeeft en voor `superadmin`/`noc_admin`/`security` geen filter, zodat deze logica niet in elke route opnieuw geschreven wordt.

    ## 7. Endpoints & Autorisatiematrix (Fase 4–7)
    Afkortingen: SA = superadmin, NOC = noc_admin, SEC = security, CL = client (alleen eigen company), BO = badgeowner (alleen zichzelf).

    ### Authenticatie & eigen profiel
    - `POST /login` -> `200 { token }` | `401`
    - `POST /login-cookie` -> `200 { message: 'Ingelogd' }` + `Set-Cookie` | `401`
    - `POST /logout` -> `204`
    - `GET /me` (alle rollen) -> `200` met `id, email, role, company_id` (en voor BO de eigen badgegegevens + `is_valid`)
    - `PATCH /me` (BO) -> mag UITSLUITEND `first_name`, `last_name`, `phone` en `email` aanpassen. Alle andere velden negeren of `400` geven. -> `200` | `400`
    - `PATCH /me/password` (alle rollen) -> vereist `currentPassword` + `newPassword`, controleert met `bcrypt.compare` -> `204` | `400`, `401`

    ### Companies & locaties
    - `GET /companies`, `GET /companies/:id` -> SA, NOC, SEC (CL: enkel eigen company, anders `404`)
    - `POST/PUT/DELETE /companies` -> SA
    - `GET /datacenters`, `GET /halls`, `GET /server-rooms` -> SA, NOC, SEC. CL ziet enkel `server-rooms` van de eigen company (`?companyId=` filter voor SA/NOC/SEC).
    - `POST/PUT/DELETE /datacenters`, `/halls`, `/server-rooms` -> SA
    - `DELETE` van een record dat nog gebruikt wordt -> `409 Conflict` (door `ON DELETE RESTRICT`)

    ### Clients (loginaccounts met `role = 'client'`)
    - `GET /clients`, `GET /clients/:id` -> SA, NOC
    - `POST /clients` -> SA, NOC: body `{ email, password, companyId }`. Controleer dat de company bestaat (`400` anders). `role` wordt server-side op `'client'` gezet. -> `201 { id, email, role, company_id }` | `400`, `409`
    - `PUT /clients/:id` -> SA, NOC (email, company, `is_active`)
    - `DELETE /clients/:id` -> SA, NOC. Bij voorkeur soft delete via `is_active = 0`, zodat `badgeowners.created_by` geldig blijft.

    ### Badgeowners
    - `GET /badgeowners` -> SA, NOC, SEC (alle), CL (eigen company). Filters via `?companyId=&status=&type=&search=` (prepared statements!). Geeft `is_valid` mee.
    - `GET /badgeowners/:id` -> SA, NOC, SEC, CL (eigen company, anders `404`)
    - `POST /badgeowners` -> SA, NOC, CL:
    - Body: `first_name`, `last_name`, `email`, `phone`, `badge_number`, `badge_type` (`'langdurig'`|`'tijdelijk'`), `valid_from`, `valid_until`, optioneel `initialPassword`.
    - Voor CL wordt `company_id` geforceerd op `req.user.company_id`. Voor SA/NOC is `companyId` verplicht in de body.
    - Validatie: `badge_type = 'tijdelijk'` -> `valid_until` verplicht en in de toekomst. `valid_until > valid_from`. `badge_number` uniek (`409`).
    - Maak in één **databanktransactie** (`connection.beginTransaction()` / `commit()` / `rollback()`) zowel de `users`-rij (`role = 'badgeowner'`) als de `badgeowners`-rij aan, zodat er nooit een half aangemaakte badgeowner overblijft.
    - `created_by = req.user.id`. -> `201` | `400`, `409`
    - `PUT /badgeowners/:id` -> SA, NOC (alle velden behalve `id`, `created_by`)
    - `PATCH /badgeowners/:id/status` -> SA, NOC: body `{ status: 'actief'|'geblokkeerd'|'ingetrokken' }`
    - `DELETE /badgeowners/:id` -> SA, NOC (verwijdert ook de gekoppelde user, via transactie)
    - SEC heeft op badgeowners UITSLUITEND leesrechten: elke schrijfactie -> `403`.

    ### Toegangsrechten (lokalen per badgeowner)
    - `GET /badgeowners/:id/access` -> SA, NOC, SEC, CL (eigen company). Geeft lokalen terug met zaal- en datacenternaam (via `JOIN`).
    - `PUT /badgeowners/:id/access` -> SA, NOC, CL (eigen company): body `{ serverRoomIds: [1, 2, 3] }`. Vervangt de volledige lijst in één transactie (`DELETE` + `INSERT`). Controleer eerst dat ALLE lokalen bij de company van de badgeowner horen. Anders `400` met `'Lokaal hoort niet bij de werkgever van deze badgeowner'`.
    - `GET /access-check?badgeNumber=...&serverRoomId=...` -> SA, NOC, SEC: `200 { allowed: true|false, reason }`. `allowed` is enkel `true` als de badge geldig is (`is_valid`) EN er een rij in `badgeowner_access` bestaat. Mogelijke redenen: `'onbekende badge'`, `'badge geblokkeerd'`, `'badge verlopen'`, `'geen toegang tot dit lokaal'`.

    ### Aannames die je in Plan Mode aan mij MOET voorleggen
    1. Mogen clients badgeowners van hun eigen company ook aanpassen, blokkeren of verwijderen, of alleen aanmaken en bekijken? (Standaard nu: aanmaken + bekijken + toegang toekennen.)
    2. Mogen clients zelf toegangsrechten tot lokalen toekennen, of doet enkel NOC dat? (Standaard nu: client mag, binnen de eigen company.)
    3. Beheert alleen de superadmin companies, datacenters, zalen en serverruimtes? (Standaard nu: ja, NOC leest mee.)
    4. Hoe krijgt een badgeowner zijn eerste wachtwoord: `initialPassword` bij aanmaak, of een uitnodigingslink? (Standaard nu: `initialPassword`.)
    5. Mag security naast raadplegen ook een badge blokkeren bij een incident? (Standaard nu: nee, alleen lezen.)

    ## 8. Optionele Uitbreidingen (alleen indien bevestigd)
    - **Badgefoto (`POST /badgeowners/:id/photo` met `multer`):** SA, NOC, CL (eigen company). `upload.single('photo')`, `fileFilter` tot `image/jpeg`, `image/png`, `image/webp`, limiet 2 MB, willekeurige bestandsnaam via `crypto.randomUUID()`. Bewaar enkel de bestandsnaam in `badgeowners.photo`. Serveer de foto's NIET publiek via `express.static`: gebruik een beveiligde route `GET /badgeowners/:id/photo` met dezelfde autorisatie.
    - **Audit log:** tabel `audit_log (id, user_id, action, entity, entity_id, created_at)` voor wijzigingen aan status en toegangsrechten (wie gaf wanneer toegang).

    ## 9. OpenAPI 3.0 Documentatie & Swagger UI (Fase 8)
    - `public/openapi.yaml` (OpenAPI `3.0.3`) met:
    - `securitySchemes`: `bearerAuth` (`http`, `bearer`, `bearerFormat: JWT`) en `cookieAuth` (`apiKey`, `in: cookie`, `name: token`).
    - Globale `security` op rootniveau. `security: []` op `/login`, `/login-cookie`, `/logout`.
    - Vermeld per endpoint in de `description` welke rollen toegang hebben (de autorisatiematrix).
    - Herbruikbare `schemas`: `Company`, `Datacenter`, `Hall`, `ServerRoom`, `Client`, `NewClient`, `Badgeowner`, `NewBadgeowner`, `UpdateBadgeowner`, `BadgeownerSelfUpdate`, `StatusUpdate`, `AccessList`, `AccessCheck`, `Credentials`, `Token`, `User`, `Error`.
    - Herbruikbare `responses`: `Unauthorized` (401), `Forbidden` (403), `NotFound` (404), `Conflict` (409), `BadRequest` (400).
    - `public/docs.html` met Swagger UI via CDN (`swagger-ui-dist@5`) wijzend naar `/openapi.yaml`.
    - Valideer met `npx @redocly/cli lint public/openapi.yaml` tot er 0 fouten zijn.

    ## 10. Testsuite (`requests.http`) & Klaar-Criteria (Fase 9)
    Maak `requests.http` voor REST Client met `# @name` en `{{login....response.body.$.token}}`. `seed.js` maakt deze testaccounts aan: `superadmin`, `noc`, `security`, `clientA` (company A), `clientB` (company B).
    1. Login per rol (`200`), login met fout wachtwoord (`401`), `GET /me` zonder token (`401`).
    2. NOC maakt een client aan voor company A (`201`), dubbel e-mailadres (`409`). Security probeert een client aan te maken (`403`).
    3. ClientA maakt een **langdurige** badgeowner aan (`201`) en een **tijdelijke** zonder `valid_until` (`400`), daarna correct (`201`).
    4. ClientA probeert `companyId` van company B mee te sturen: wordt genegeerd, de badgeowner valt onder company A.
    5. ClientB vraagt een badgeowner van company A op (`404`) en probeert die aan te passen (`404` of `403`, volgens de matrix).
    6. ClientA kent een lokaal van company A toe (`200`) en een lokaal van company B (`400`).
    7. Security leest badgeowners en hun status (`200`) en probeert een status te wijzigen (`403`).
    8. NOC blokkeert een badge (`200`). `GET /access-check` geeft daarna `allowed: false, reason: 'badge geblokkeerd'`.
    9. Badgeowner logt in, wijzigt zijn telefoonnummer via `PATCH /me` (`200`) en probeert `status` of `badge_type` mee te sturen: wordt geweigerd of genegeerd en blijft ongewijzigd.
    10. Badgeowner probeert `GET /badgeowners` (`403`).
    11. Superadmin kan alles (steekproef op elke resource).
    12. Controleer `login-cookie` via `curl -i` op `HttpOnly` en `SameSite=Strict`.

    Je bent pas klaar als:
    1. Alle bestanden aanwezig zijn en `server.js` foutloos start.
    2. `database.sql` heruitvoerbaar is en `npm run seed` de testaccounts aanmaakt.
    3. Elke rij van de autorisatiematrix minstens één test in `requests.http` heeft.
    4. `npx @redocly/cli lint public/openapi.yaml` slaagt zonder fouten.
    5. Nergens string-interpolatie in SQL-queries voorkomt.
    6. Je een korte samenvatting geeft van de gemaakte bestanden, de definitieve autorisatiematrix en de openstaande handmatige stappen (zoals `database.sql` uitvoeren en `npm run seed` draaien).
    Start de server niet blijvend op de achtergrond in een blokkerend proces; ik draai zelf `npm run dev`.
```

* Prompt 2: Angular 22 applicatie setup
```
    [swarm](slashCommand;swarm) 
        Je bent een ervaren Senior Angular 22 Architect en Full-Stack Technical Lead.
        Je bouwt een productieklare, maar voor een junior fullstack developer uitstekend leesbare en onderhoudbare Angular 22-applicatie voor **badgebeheer in datacenters**, met rolgebaseerde toegang.

        ## 0. Werkwijze: Architect & Bouwploeg (VERPLICHT)
        1. Werk NIET zomaar alles blind uit in één ongecontroleerde run.
        2. Stel EERST een helder, gefaseerd uitvoeringsplan op (Plan Mode) en wacht op mijn akkoord voordat je code schrijft of bestanden wijzigt.
        3. Neem in je plan op:
        - een **schermmatrix**: welke rol ziet welke pagina, link en knop;
        - een lijst **afwijkingen** tussen het API-contract in sectie 5 en de echte API-code (zie sectie 1);
        - een lijst **open vragen** over de aannames in sectie 6.
        4. Voer het goedgekeurde plan daarna stapsgewijs uit per fase (Project & Proxy -> Modellen & API-laag -> Auth, Rollen & Guards -> Badgeowners & Toegangsrechten -> Clients & Locaties -> Profiel & Access-check -> Verificatie).
        5. Documenteer architectuurkeuzes en poort-/omgevingsinstellingen kort en helder.

        ## 1. Context & Bestaande Backend
        - In deze bovenliggende werkmap staat `badgemanagement-api`: een werkende Express 5 REST API met Node.js 22+, MySQL (databank `badgemanagement`), `bcrypt`, `jsonwebtoken` en `cookie-parser` (en `multer` als de optionele badgefoto-upload gebouwd is).
        - Pas `api` NIET aan. De API draait op `http://localhost:3000`.
        - **Lees in Fase 1 eerst `badgemanagement-api/public/openapi.yaml` en de routes in `server.js` (of `routes/`).** De echte API is leidend. Wijkt een veldnaam, statuscode of endpoint af van sectie 5, pas dan de frontend aan en meld de afwijking. Ontbreekt er iets wat de frontend echt nodig heeft, stel dan een API-wijziging voor en wacht op mijn akkoord.
        - Naast `api` werk je inAngular 22-project aan genaamd `badgemanagement-app` (draait op `http://localhost:4200`).
        - Testaccounts per rol worden aangemaakt met `npm run seed` in de API (superadmin, noc, security, clientA, clientB).

        ## 2. Documentatie: Werk Strikt met Angular 22
        - Gebruik uitsluitend de actuele Angular 22-standaard, nooit verouderde Angular-patronen uit het geheugen.
        - Heb je toegang tot de Angular CLI MCP-server, roep dan eerst `get_best_practices` aan en gebruik `search_documentation` op `angular.dev` bij iedere twijfel (zeker bij Signal Forms-validatie zoals voorwaardelijke `required`).
        - Zonder MCP-server: lees eerst `https://angular.dev/assets/context/best-practices.md` en gebruik `https://angular.dev/llms.txt` als index naar `angular.dev`.
        - Volg die best practices, behalve waar de strikte regels hieronder expliciet iets specifieks voorschrijven.

        ## 3. Project Aanmaken & Structuur (Fase 1)
        - Controleer eerst `ng version` (Angular CLI 22.x) en `node -v` (22+).
        - Maak het project niet-interactief aan met `ng new badgemanagement-app`:
        - Gewone CSS (`--style=css`), GEEN SSR/SSG (`--ssr=false`), met routing (`--routing=true`).
        - Gebruik `--ai-config` passend bij jouw eigen tool (controleer opties via `ng new --help`).
        - Installeer GEEN extra npm-pakketten (geen Tailwind, geen Angular Material, geen NgRx, geen icon-libraries).
        - Schrijf alle componenttemplates en stijlen inline in de `.ts`-bestanden. Verwijder ongebruikte `app.html`, `app.css` en `app.spec.ts`. Genereer nieuwe componenten met `--inline-template --inline-style --skip-tests` en services/guards met `--skip-tests`.
        - Volg de moderne Angular 20+ naamgeving: GEEN `.component`- of `.service`-achtervoegsels in bestands- of klassennamen (dus `pages/login/login.ts` met `export class Login`, `services/auth.ts` met `export class Auth`, selector met prefix `app-` in kebab-case).
        - Registreer de Nederlandse (Belgische) locale in `app.config.ts` (`registerLocaleData(localeNlBe)` uit `@angular/common/locales/nl-BE` + `{ provide: LOCALE_ID, useValue: 'nl-BE' }`) zodat datums als `dd/MM/yyyy HH:mm` getoond worden.
        - Zet gedeelde basisstijlen onderaan `src/styles.css`:
        - `form { display: flex; flex-direction: column; gap: 0.5rem; max-width: 400px; }`
        - `label { display: flex; flex-direction: column; gap: 0.25rem; }`
        - `.error { color: #dd0031; margin: 0; }`
        - `.success { color: #2e7d32; }`
        - `.status-actief { color: #2e7d32; } .status-geblokkeerd { color: #e65100; } .status-ingetrokken { color: #dd0031; }`
        - `table { border-collapse: collapse; } th, td { padding: 0.25rem 0.5rem; border-bottom: 1px solid #ddd; text-align: left; }`
        - Hanteer exact deze mappenstructuur onder `badgemanagement-app/src/app/`:
        - `components/badgeowner-form/badgeowner-form.ts`
        - `components/badgeowner-list/badgeowner-list.ts`
        - `components/access-editor/access-editor.ts`
        - `components/status-label/status-label.ts`
        - `guards/auth-guard.ts`
        - `guards/role-guard.ts`
        - `models/role.ts`
        - `models/user.ts`
        - `models/company.ts`
        - `models/location.ts` (`Datacenter`, `Hall`, `ServerRoom`)
        - `models/client.ts`
        - `models/badgeowner.ts`
        - `models/access.ts` (`AccessCheckResult`)
        - `pages/login/login.ts`
        - `pages/dashboard/dashboard.ts`
        - `pages/profile/profile.ts`
        - `pages/badgeowners/badgeowners.ts`
        - `pages/badgeowner-new/badgeowner-new.ts`
        - `pages/badgeowner-detail/badgeowner-detail.ts`
        - `pages/clients/clients.ts`
        - `pages/locations/locations.ts`
        - `pages/access-check/access-check.ts`
        - `services/api.ts`
        - `services/auth.ts`
        - `services/badgeowner-store.ts`
        - `services/client-store.ts`
        - `services/location-store.ts`
        - `utils/date.ts`
        - `app.config.ts`, `app.routes.ts`, `app.ts`

        ## 4. Koppeling met Express via Angular Proxy (Fase 2)
        - Gebruik de Angular dev-server als proxy zodat de browser alles op `http://localhost:4200` ziet en de `httpOnly`-cookie zonder extra CORS-configuratie meegestuurd wordt. Zo botst `/badgeowners` als frontend-pagina ook niet met `/badgeowners` van de API.
        - Maak `src/proxy.conf.json`: stuur `"/api/**"` naar `"target": "http://localhost:3000"`, `"secure": false`, met `"pathRewrite": { "^/api": "" }`.
        - Registreer `"proxyConfig": "src/proxy.conf.json"` in `angular.json` onder `projects.badgemanagement-app.architect.serve.options`.
        - Opmerking voor eventuele losse productie-origins zonder proxy: dan moet op de API `cors({ origin: process.env.CORS_ORIGIN, credentials: true })` vóór alle middleware en routes staan (nooit `origin: '*'`), en in `fetch()` moet `credentials: 'include'`.
        - Maak TypeScript-types in `src/app/models/`:
        - `Role`: `type Role = 'superadmin' | 'noc_admin' | 'security' | 'client' | 'badgeowner'`, plus een `ROLE_LABELS: Record<Role, string>` (`'Superadmin'`, `'NOC-admin'`, `'Security'`, `'Client'`, `'Badgeowner'`).
        - `User`: `{ id: number; email: string; role: Role; company_id: number | null; badgeowner?: Badgeowner }`
        - `Company`: `{ id: number; name: string; vat_number: string | null }`
        - `Datacenter`: `{ id: number; name: string; address: string }`
        - `Hall`: `{ id: number; datacenter_id: number; name: string }`
        - `ServerRoom`: `{ id: number; hall_id: number; company_id: number; name: string; hall_name?: string; datacenter_name?: string }`
        - `Client`: `{ id: number; email: string; company_id: number; company_name?: string; is_active: number }`
        - `Badgeowner`: `{ id: number; user_id: number | null; company_id: number; company_name?: string; first_name: string; last_name: string; email: string; phone: string | null; badge_number: string; badge_type: 'langdurig' | 'tijdelijk'; valid_from: string; valid_until: string | null; status: 'actief' | 'geblokkeerd' | 'ingetrokken'; is_valid: number; photo?: string | null }`
        - `AccessCheckResult`: `{ allowed: boolean; reason: string }`
        - Let op: `is_active` en `is_valid` zijn `0` of `1` (MySQL `TINYINT(1)` / berekende expressie), geen boolean. Datums komen binnen als ISO-strings.
        - Bouw één centrale API-hulplaag in `src/app/services/api.ts` (geen service, gewone geëxporteerde functies):
        - `class ApiError extends Error { constructor(message: string, public status: number) }`, zodat componenten `401`, `403` en `404` van elkaar kunnen onderscheiden.
        - `api<T>(path: string, options: RequestInit = {}): Promise<T>`: roept `fetch('/api' + path, options)` aan.
        - Bij `response.status === 204`: geef `null` terug (geen body te parsen).
        - Lees `const data = await response.json();`.
        - Controleer expliciet `if (!response.ok)`: gooi `new ApiError(data.error ?? 'Onbekende fout', response.status)`.
        - `sendJson<T>(method: string, path: string, body: object)`: roept `api()` aan met `Content-Type: application/json` en `JSON.stringify(body)`.
        - `buildQuery(params: Record<string, string | number | undefined>)`: bouwt een querystring via `URLSearchParams` en laat lege waarden weg. Plak waarden nooit zelf aan elkaar in een URL.
        - `utils/date.ts`:
        - `toInputDateTime(iso: string | null)`: zet een API-datum om naar de waarde voor `<input type="datetime-local">` (`YYYY-MM-DDTHH:mm`).
        - `toApiDateTime(local: string)`: zet de inputwaarde om naar het formaat dat de API verwacht. Controleer dat formaat in de API-code.

        ## 5. Het Verwachte API-Contract (controleer tegen de echte API!)
        Alle antwoorden zijn JSON. Foutantwoorden hebben altijd de vorm `{ "error": "tekst" }`.
        Betekenis van de statuscodes in de UI:
        - `401`: niet (meer) ingelogd. Toon "Je sessie is verlopen, log opnieuw in" met een link naar `/login`.
        - `403`: jouw rol mag dit niet. Toon "Je hebt geen rechten voor deze actie".
        - `404`: bestaat niet of valt buiten je company. Toon "Niet gevonden". Verklap nooit dat het record bij een andere company bestaat.
        - `409`: conflict (dubbel e-mailadres of badgenummer, of het record wordt nog gebruikt). Toon de foutmelding van de server.

        Rollen: SA = superadmin, NOC = noc_admin, SEC = security, CL = client (alleen eigen company), BO = badgeowner (alleen zichzelf).

        **Authenticatie & profiel (er is GEEN `/register`: accounts worden aangemaakt door een hogere rol)**
        - `POST /login-cookie`: body `{ email, password }` -> `200 { message: "Ingelogd" }` + `httpOnly`-cookie `token` | `401`
        - `POST /logout` -> `204`
        - `GET /me` (alle rollen) -> `200 User` (BO: met badgegegevens + `is_valid`) | `401`
        - `PATCH /me` (BO): body UITSLUITEND `{ first_name, last_name, phone, email }` -> `200` | `400`
        - `PATCH /me/password` (alle rollen): `{ currentPassword, newPassword }` -> `204` | `400`, `401`

        **Companies & locaties**
        - `GET /companies` (SA, NOC, SEC; CL alleen eigen company), `POST/PUT/DELETE /companies` (SA)
        - `GET /datacenters`, `GET /halls`, `GET /server-rooms?companyId=` (SA, NOC, SEC; CL krijgt automatisch enkel de eigen lokalen)
        - `POST/PUT/DELETE /datacenters`, `/halls`, `/server-rooms` (SA). Een `DELETE` op een record dat nog gebruikt wordt geeft `409`.

        **Clients**
        - `GET /clients`, `GET /clients/:id`, `POST /clients` `{ email, password, companyId }`, `PUT /clients/:id`, `DELETE /clients/:id` (SA, NOC)

        **Badgeowners**
        - `GET /badgeowners?companyId=&status=&type=&search=` (SA, NOC, SEC; CL eigen company)
        - `GET /badgeowners/:id` (SA, NOC, SEC; CL eigen company, anders `404`)
        - `POST /badgeowners` (SA, NOC, CL): `{ first_name, last_name, email, phone, badge_number, badge_type, valid_from, valid_until, initialPassword, companyId? }`. `companyId` is enkel verplicht voor SA/NOC; voor CL zet de server zelf de company. -> `201` | `400`, `409`
        - `PUT /badgeowners/:id`, `PATCH /badgeowners/:id/status` `{ status }`, `DELETE /badgeowners/:id` (SA, NOC)
        - `GET /badgeowners/:id/access` (SA, NOC, SEC; CL eigen company) -> lijst van `ServerRoom` met `hall_name` en `datacenter_name`
        - `PUT /badgeowners/:id/access` (SA, NOC, CL): `{ serverRoomIds: number[] }` -> `200` | `400` (lokaal van een andere company)
        - `GET /access-check?badgeNumber=&serverRoomId=` (SA, NOC, SEC) -> `200 AccessCheckResult`

        ## 6. Authenticatie, Rollen, Guards & Routing (Fase 3)
        **Gouden regel:** rollen in de frontend bepalen enkel wat je TOONT (UX). De echte beveiliging zit in de API. Ga er nooit van uit dat een verborgen knop een actie onmogelijk maakt, en vang `403`/`404` van de server altijd netjes op.

        - Maak `services/auth.ts` met `@Service()` (Angular 22-notatie voor `providedIn: 'root'`):
        - `user = signal<User | null>(null)`
        - `isLoggedIn = computed(() => this.user() !== null)`
        - `role = computed(() => this.user()?.role ?? null)`
        - `roleLabel = computed(() => ...)` via `ROLE_LABELS`
        - `hasRole(...roles: Role[]): boolean`: `true` als de huidige rol in de lijst staat. `superadmin` geeft ALTIJD `true` (god mode).
        - Afgeleide `computed()`-rechten, zodat templates leesbaar blijven:
            - `canManageClients` (SA, NOC)
            - `canViewBadgeowners` (SA, NOC, SEC, CL)
            - `canCreateBadgeowners` (SA, NOC, CL)
            - `canEditBadgeowners` (SA, NOC)
            - `canChangeStatus` (SA, NOC)
            - `canEditAccess` (SA, NOC, CL)
            - `canCheckAccess` (SA, NOC, SEC)
            - `canViewLocations` (SA, NOC, SEC)
            - `canManageLocations` (SA)
            - `isBadgeowner` (BO)
        - `login(email, password)`: roept `POST /login-cookie` aan en daarna `await this.loadMe()`.
        - `logout()`: roept `POST /logout` aan en zet `this.user.set(null)`.
        - `loadMe()`: roept in `try/catch` `GET /me` aan en zet `user`, of zet `user` op `null` bij een fout (zoals `401`).
        - `updateProfile(data)`: `PATCH /me` met UITSLUITEND de 4 toegestane velden (bouw het object expliciet op, stuur nooit het hele model mee), en werk daarna `user` bij.
        - `changePassword(currentPassword, newPassword)`: `PATCH /me/password`.
        - Maak `guards/auth-guard.ts` als functionele guard (`CanActivateFn`):
        - **KRITIEK:** roep `inject(Auth)` en `inject(Router)` aan VÓÓR de eerste `await` (anders treedt fout `NG0203` op).
        - Wacht op `await auth.loadMe()` zodat een paginaverversing (F5) de cookie opnieuw verifieert.
        - Geef `true` terug als `auth.isLoggedIn()`, anders `router.createUrlTree(['/login'])`.
        - Maak `guards/role-guard.ts` als factory: `roleGuard(...roles: Role[]): CanActivateFn`:
        - Ook hier: `inject()` VÓÓR de eerste `await`.
        - Laad de gebruiker als die nog niet geladen is (`if (!auth.user()) await auth.loadMe();`).
        - Niet ingelogd -> `/login`. Ingelogd maar rol niet toegestaan (`!auth.hasRole(...roles)`) -> `router.createUrlTree(['/dashboard'])`.
        - Configureer `app.routes.ts`. Gebruik `withComponentInputBinding()` in `provideRouter`, zodat `:id` als signal input (`id = input.required<string>()`) binnenkomt:
        - `''` -> `redirectTo: 'dashboard', pathMatch: 'full'`
        - `'login'` -> `Login`
        - `'dashboard'` -> `Dashboard` met `canActivate: [authGuard]`
        - `'profile'` -> `Profile` met `canActivate: [authGuard]`
        - `'badgeowners'` -> `Badgeowners` met `canActivate: [roleGuard('noc_admin', 'security', 'client')]`
        - `'badgeowners/new'` -> `BadgeownerNew` met `canActivate: [roleGuard('noc_admin', 'client')]` (VÓÓR `badgeowners/:id` plaatsen!)
        - `'badgeowners/:id'` -> `BadgeownerDetail` met `canActivate: [roleGuard('noc_admin', 'security', 'client')]`
        - `'clients'` -> `Clients` met `canActivate: [roleGuard('noc_admin')]`
        - `'locations'` -> `Locations` met `canActivate: [roleGuard('noc_admin', 'security')]`
        - `'access-check'` -> `AccessCheck` met `canActivate: [roleGuard('noc_admin', 'security')]`
        - `'**'` -> `redirectTo: 'dashboard'`
        - (`superadmin` hoeft niet in de lijsten: `hasRole()` laat die altijd toe.)

        ### Aannames (identiek aan de API-prompt) die je in Plan Mode aan mij MOET voorleggen
        1. Clients mogen badgeowners van hun eigen company aanmaken, bekijken en toegangsrechten geven, maar niet aanpassen, blokkeren of verwijderen.
        2. Alleen de superadmin beheert companies, datacenters, zalen en serverruimtes. NOC en security kijken mee (alleen lezen).
        3. Een badgeowner krijgt bij aanmaak een `initialPassword` en kan dat daarna zelf wijzigen.
        4. Security leest alleen en kan niets blokkeren.
        5. Wijken de antwoorden af in de API die ik al gebouwd heb, volg dan de API.

        ## 7. Services, Pagina's, Signal Forms & Functies (Fase 4–6)
        - **Belangrijke regel voor alle data-acties:** pas altijd *eerst* de server aan (`await api(...)`) en werk *daarna* pas de lokale signal bij met het serverantwoord.
        - **Signals & OnPush-regel:** muteer nooit arrays of objecten in een signal (geen `.push()`, geen `obj.x = ...`). Geef in `update()` altijd een nieuwe array of een nieuw object terug (`[...list, item]`, `.map()`, `.filter()`, `{ ...obj, status }`).
        - **Foutweergave:** elke pagina en component heeft een `errorMessage = signal('')`. Vang fouten op met `try/catch` en `(error as ApiError).message`. Bij `401` toon je een link naar `/login`.

        ### Stores
        - **`services/badgeowner-store.ts` (`@Service()`):**
        - `badgeowners = signal<Badgeowner[]>([])`, `selected = signal<Badgeowner | null>(null)`, `access = signal<ServerRoom[]>([])`
        - `validCount = computed(() => this.badgeowners().filter(b => b.is_valid === 1).length)`
        - `temporaryCount = computed(() => this.badgeowners().filter(b => b.badge_type === 'tijdelijk').length)`
        - `load(filters)` (via `buildQuery`), `loadOne(id)`, `create(data)`, `update(id, data)`, `setStatus(id, status)`, `remove(id)`, `loadAccess(id)`, `saveAccess(id, serverRoomIds)`, `clear()`.
        - **`services/client-store.ts` (`@Service()`):** `clients` signal + `load()`, `create()`, `update()`, `deactivate()`, `clear()`.
        - **`services/location-store.ts` (`@Service()`):** signals `companies`, `datacenters`, `halls`, `serverRooms` + `loadAll()`, `loadServerRooms(companyId?)`, aanmaak- en verwijdermethodes (enkel gebruikt door SA), `clear()`.
        - `roomsGrouped = computed(...)`: groepeert serverruimtes per datacenter en daarbinnen per zaal (nieuwe objecten/arrays, geen mutatie) voor overzichtelijke weergave.

        ### Pagina's & componenten
        - **`pages/login/login.ts`:**
        - Signal Forms (`@angular/forms/signals`: `form`, `FormField`, `required`, `email`) op `email` en `password`. De submitknop is uitgeschakeld als het formulier ongeldig is.
        - Navigeert bij succes naar `['/dashboard']` en toont serverfouten (zoals `401`) in `errorMessage`.
        - Er is GEEN registratielink (accounts worden aangemaakt door een hogere rol).
        - **`pages/dashboard/dashboard.ts`:**
        - Toont "Welkom, <email> (<rolnaam>)" en per rol enkel de relevante tegels via `@if`:
            - NOC/SA: Clients, Badgeowners, Locaties, Access-check
            - SEC: Badgeowners, Locaties, Access-check
            - CL: Mijn badgeowners, Nieuwe badgeowner
            - BO: Mijn gegevens, met de status en geldigheid van de eigen badge
        - **`components/status-label/status-label.ts`:**
        - Input `status` en `isValid` (`input.required()`). Toont "Actief", "Geblokkeerd", "Ingetrokken" of "Verlopen" met de juiste CSS-klasse.
        - Een actieve badge met `isValid === 0` toont "Verlopen".
        - **`components/badgeowner-list/badgeowner-list.ts`:**
        - Tabel via `@for (b of store.badgeowners(); track b.id)` met een `@empty`-blok "Geen badgeowners gevonden".
        - Kolommen: naam, badgenummer, type, geldig tot (`| date: 'dd/MM/yyyy HH:mm'`, of "Onbeperkt" bij `null`), status (`app-status-label`) en een link naar `/badgeowners/:id`. De kolom "Company" alleen als de rol geen client is.
        - Toont bovenaan `validCount()` en `temporaryCount()`.
        - **`pages/badgeowners/badgeowners.ts`:**
        - Filterbalk met zoekveld, status, type en (niet voor CL) company-select uit `locationStore.companies()`. Na het indienen: `await store.load(filters)`.
        - Knop "Nieuwe badgeowner" enkel `@if (auth.canCreateBadgeowners())`.
        - Implementeert `OnInit` en laadt in `async ngOnInit()` de lijst (en voor niet-clients de companies).
        - **`components/badgeowner-form/badgeowner-form.ts`** (hergebruikt voor aanmaken én bewerken):
        - Inputs: `initial` (optioneel, voor bewerken) en `mode: 'create' | 'edit'`. Output: `saved`.
        - Signal Forms met:
            - `required` op `first_name`, `last_name`, `email` (+ `email`-validator), `badge_number`, `badge_type`, `valid_from`;
            - `minLength(8)` op `initialPassword`, alleen in `create`-mode;
            - **voorwaardelijk `required` op `valid_until` als `badge_type === 'tijdelijk'`** (gebruik de `when`-optie van de validator, controleer de exacte API in de docs);
            - een eigen validator: `valid_until` moet na `valid_from` liggen ("De einddatum moet na de startdatum liggen").
        - Toon het veld `valid_until` enkel via `@if` als het type `tijdelijk` is. Wissel je naar `langdurig`, zet `valid_until` dan op leeg.
        - Company-select enkel voor SA/NOC. Voor CL wordt geen `companyId` meegestuurd: de server bepaalt dat.
        - Toon veldfouten pas als `touched() && invalid()`.
        - Reset na succesvol aanmaken met `this.badgeForm().reset({...})` (niet alleen het model, zodat de `touched`/`dirty`-vlaggen ook gereset worden).
        - Bouw het verzendobject expliciet op met alleen toegestane velden. Gebruik `toApiDateTime()` voor de datums.
        - **`pages/badgeowner-new/badgeowner-new.ts`:**
        - Gebruikt `app-badgeowner-form` in `create`-mode en navigeert bij succes naar `/badgeowners/<nieuw id>`.
        - Toont serverfouten zoals `409` ("Badgenummer bestaat al").
        - **`pages/badgeowner-detail/badgeowner-detail.ts`:**
        - `id = input.required<string>()`. In `async ngOnInit()` worden `store.loadOne(+this.id())` en `store.loadAccess(+this.id())` aangeroepen. Bij `404` toon je "Badgeowner niet gevonden" (ook als die bij een andere company hoort).
        - Toont de gegevens read-only. Daarna:
            - `@if (auth.canEditBadgeowners())`: knop "Bewerken", die `app-badgeowner-form` in `edit`-mode toont.
            - `@if (auth.canChangeStatus())`: status-select + knop "Status opslaan". Vraag bij `ingetrokken` eerst bevestiging via `confirm('Badge definitief intrekken?')`.
            - `@if (auth.canEditBadgeowners())`: knop "Verwijderen" met `confirm()`, daarna terug naar `/badgeowners`.
            - Altijd `app-access-editor`, met `readonly` op `true` als `!auth.canEditAccess()`.
        - **`components/access-editor/access-editor.ts`:**
        - Inputs: `badgeowner` (`input.required<Badgeowner>()`) en `readonly` (`input(false)`).
        - Laadt de serverruimtes van de company van de badgeowner (`locationStore.loadServerRooms(badgeowner.company_id)`).
        - Toont ze gegroepeerd per datacenter > zaal (`roomsGrouped()`), met een checkbox per lokaal.
        - Lokale `selectedIds = signal<number[]>([])`, gevuld vanuit `store.access()`. Een toggle geeft altijd een nieuwe array terug.
        - `isDirty = computed(...)` vergelijkt met de opgeslagen lijst. De knop "Toegang opslaan" is enkel actief als `isDirty()` en niet `readonly`.
        - Opslaan via `await store.saveAccess(id, selectedIds())`. Toon bij `400` de serverfout (lokaal van een andere company) en een succesmelding "Toegangsrechten opgeslagen".
        - In `readonly`-mode: geen checkboxes, alleen een lijst van de lokalen waartoe de badgeowner toegang heeft.
        - **`pages/clients/clients.ts`** (SA, NOC):
        - Tabel met clients (e-mail, company, actief ja/nee) via `@for` + `@empty`.
        - Formulier "Nieuwe client" met Signal Forms: `email` (`required`, `email`), `password` (`required`, `minLength(8)`) en `companyId` (`required`, select uit companies). Toon `409` bij een bestaand e-mailadres.
        - Knop "Deactiveren" met `confirm()`.
        - **`pages/locations/locations.ts`** (SA, NOC, SEC):
        - Overzicht per company > datacenter > zaal > serverruimte.
        - `@if (auth.canManageLocations())`: kleine Signal Forms om een company, datacenter, zaal of serverruimte toe te voegen (zaal kiest een datacenter, serverruimte kiest een zaal + company), plus verwijderknoppen. Toon `409` als "Kan niet verwijderen: nog in gebruik".
        - **`pages/access-check/access-check.ts`** (SA, NOC, SEC):
        - Signal Form met `badgeNumber` (`required`) en `serverRoomId` (`required`, select uit serverruimtes met datacenter- en zaalnaam).
        - Toont het resultaat duidelijk: groen "Toegang toegestaan" of rood "Toegang geweigerd: <reason>".
        - Gebruik `checking = signal(false)` om dubbelklikken te blokkeren.
        - **`pages/profile/profile.ts`** (alle rollen):
        - Toont e-mail en rol.
        - `@if (auth.isBadgeowner())`: read-only badge-info (badgenummer, type, geldigheid, `app-status-label`) + Signal Form "Mijn gegevens" met alleen `first_name`, `last_name`, `phone` en `email` (vooraf ingevuld met de huidige waarden). Opslaan via `auth.updateProfile()` en toon "Gegevens bijgewerkt".
        - Voor alle rollen: formulier "Wachtwoord wijzigen" met `currentPassword` (`required`), `newPassword` (`required`, `minLength(8)`) en `confirmPassword` (eigen validator: moet gelijk zijn aan `newPassword`). Reset het formulier na succes.
        - **`app.ts` (hoofdcomponent & navigatie):**
        - Navigatiebalk via `@if (auth.isLoggedIn())`:
            - Ingelogd: altijd `/dashboard` en `/profile`. Verder enkel als de rol het mag: `/badgeowners` (`canViewBadgeowners`), `/clients` (`canManageClients`), `/locations` (`canViewLocations`), `/access-check` (`canCheckAccess`). Allemaal met `routerLinkActive="active"`. Rechts: `auth.user()?.email`, `auth.roleLabel()` en de knop `Uitloggen`.
            - Uitgelogd: enkel `/login`.
        - In `logout()`:
            1. `await this.auth.logout()`
            2. `clear()` op ALLE stores (zodat de volgende gebruiker geen data van de vorige ziet)
            3. `this.router.navigate(['/login'])`
        - **Optioneel (alleen als de API de badgefoto-upload heeft):**
        - In `badgeowner-detail` een foto-upload met `<input type="file" accept="image/jpeg, image/png, image/webp">`, een `preview` via `URL.createObjectURL(file)` en `new FormData()` met `formData.append('photo', file)`. ZET NOOIT handmatig een `Content-Type`-header bij `FormData`.
        - Toon de foto via `<img [src]="'/api/badgeowners/' + id + '/photo'">` (de cookie gaat automatisch mee via de proxy).

        ## 8. Strikte Architectuurregels & Verboden
        - Gebruik standalone componenten, `inject()` in plaats van constructor injection, `@Service()`, signals + `computed()`, signal `input()`/`output()`, native control flow (`@if`, `@for`, `@switch`), Signal Forms (`FormField` in `imports` en imports uit `@angular/forms/signals`) en `fetch()` met `async/await`.
        - **VERBODEN in `src/`:** GEEN `rxjs`, GEEN `Observable`, GEEN `subscribe()`, GEEN `HttpClient`, GEEN `async` pipe, GEEN `Subject`/`BehaviorSubject`, GEEN `toSignal()`/`toObservable()`, GEEN interceptors, GEEN `NgModules`, GEEN `*ngIf`/`*ngFor`, GEEN `@Input()`/`@Output()`-decorators.
        - **Beveiliging in de frontend:**
        - Bewaar NOOIT tokens in `localStorage`, `sessionStorage` of een JS-variabele: authenticatie loopt UITSLUITEND via de `httpOnly`-cookie.
        - Zet NOOIT `JWT_SECRET`, databasewachtwoorden of andere geheimen in de frontend (ook niet in `environment.ts`).
        - Gebruik nooit `innerHTML` of `bypassSecurityTrust...` met data van de API. Angular-interpolatie `{{ }}` escapet automatisch tegen XSS.
        - Stuur bij elke schrijfactie enkel whitelisted velden mee. Stuur nooit `role`, `status`, `company_id` of `user_id` mee vanuit formulieren waar die rol daar geen recht op heeft.
        - Rolcontroles in de UI zijn enkel UX: de API blijft de bron van waarheid.
        - Alle zichtbare UI-teksten en foutmeldingen zijn in het Nederlands. Code-identificatoren (klassen, methoden, variabelen) zijn beschrijvend in het Engels, met korte Nederlandse commentaarregels die uitleggen WAAROM iets gebeurt.
        - Houd componenten klein en eenvoudig (geen lazy loading, geen NgRx, geen overbodige abstracties).

        ## 9. Klaar-Criteria & Verificatie
        1. `ng build` in `badgemanagement-app/` slaagt volledig zonder fouten of warnings over ontbrekende imports.
        2. Controleer dat er nergens `rxjs`, `Observable`, `subscribe`, `HttpClient`, `localStorage` of `innerHTML` in `badgemanagement-app/src/` voorkomt.
        3. Maak `badgemanagement-app/README.md` met de startinstructies en een **handmatige testlijst per rol**:
        - **Superadmin:** ziet alle menu-items, kan een company, datacenter, zaal en serverruimte aanmaken.
        - **NOC:** maakt een client aan (en ziet een `409` bij een dubbel e-mailadres), blokkeert een badge en ziet de status wijzigen.
        - **Security:** ziet badgeowners en de access-check, maar GEEN bewerk-, status- of verwijderknoppen. Een manuele URL naar `/clients` stuurt terug naar `/dashboard`.
        - **ClientA:** maakt een langdurige en een tijdelijke badgeowner aan (een tijdelijke zonder einddatum wordt geweigerd) en kent alleen lokalen van company A toe. Een manuele URL naar een badgeowner van company B geeft "Niet gevonden".
        - **Badgeowner:** ziet enkel Dashboard en Profiel, past de eigen gegevens en het wachtwoord aan. Een manuele URL naar `/badgeowners` stuurt terug naar `/dashboard`.
        - **Uitloggen en inloggen als een andere rol:** geen data van de vorige gebruiker zichtbaar.
        - **F5 op een beveiligde pagina:** je blijft ingelogd (de cookie wordt opnieuw geverifieerd).
        4. Start `ng serve` NIET zelf (die blijft hangen in de terminal). Dat doe ik zelf na oplevering.
        5. Geef na elke voltooide fase een kort overzicht van de gemaakte/aangepaste bestanden en wat ik lokaal moet testen voordat we naar de volgende fase gaan.

        In deze stijl uitwerken: https://www.securitas.be/
        Gebruik een harmonieus kleurenpatroon via: https://coolors.co/
```

* Prompt 3: Audit codebase
```
READ ONLY. REACT IN THIS CHAT.
Check this codebase against the modern webapplication design for Angular 22 and propose changes
Check if API is secure
```

## Handmatige code-wijziging (aanpassing of verbetering)
minstens twee plaatsen waar je de code van de AI zelf hebt aangepast of verbeterd, met de reden waarom:

* Wijziging van creatie-methode badge_number in 
badge_number wordt niet meer handmatig als vrije VARCHAR-tekst ingevuld, maar automatisch op de server gegenereerd als een unieke UUID v4 via crypto.randomUUID(). De waarde wordt opgeslagen als CHAR(36) NOT NULL UNIQUE en geblokkeerd voor wijzigingen bij een PUT-request. De UNIQUE-constraint in MySQL garandeert samen met een automatische retry bij een uitzonderlijke botsing dat twee badges nooit hetzelfde nummer krijgen. Daarnaast zijn willekeurige UUID's uit node:crypto niet te voorspellen, terwijl handmatige nummers zoals BADGE-1001 en BADGE-1002 makkelijk te raden of af te lopen zijn via /access-check. Omdat elk nummer nu exact hetzelfde formaat van 36 tekens volgt, verdwijnen typfouten, spaties en verschillende notaties vanzelf. De server negeert bovendien elk badge_number uit de request body bij het aanmaken en staat geen aanpassingen achteraf toe, zodat een uitgegeven badgesleutel niet vervalst of overschreven kan worden. Doordat die sleutel vast blijft staan, verwijzen toegangscontroles, blokkeringen en incidentmeldingen altijd naar precies dezelfde badge.



* Agent analyse van verschillende security websites om tot eigen huisstijl te komen
De agent maakte een vrij generic webpage voor de applicatie. Door deze gericht te sturen naar verschillende websites kon deze trends en stijlen vergelijken. Het uiteindelijke resultaat is een moderne applicatie met een haronieus kleurenpatroon.
Deze wijzigingen zijn zichtbaar in ./toegangsbadgemanagement_datacenter/src/appstyles.css
