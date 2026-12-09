# Stappenplan opstart API & Angular-app
## Opstart API

## Opstart Angular-app

# Logingegevens Superadmin & Client
* Superadmin
    * superadmin@badgemanagement.be
    * SuperAdmin123!

* Client (CloudCore NV)
    * clienta@cloudcore.be
    * ClientA123!

# Tabel Endpoints
een tabel met je endpoints: methode, URL, wat er in de body zit en welke statuscodes je terugstuurt

# AI-logboek
welke AI-tools je gebruikte, je drie belangrijkste prompts en minstens twee plaatsen waar je de code van de AI zelf hebt aangepast of verbeterd, met de reden waarom

## AI-tools
- Google Gemini's Antigravity
- VS Code built in Cline Agent
- Dia webbrowser, chatfunctie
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

```
## Handmatige code-wijziging (aanpassing of verbetering)
minstens twee plaatsen waar je de code van de AI zelf hebt aangepast of verbeterd, met de reden waarom