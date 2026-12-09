Open vragen (30 punten)
Beantwoord elke vraag in antwoorden.md in de root van je repository, in 150 à 250 woorden.

AI mag je gebruiken om te zoeken en bij te leren, maar het antwoord moet van jou zijn: controleer wat de AI beweert en vermeld minstens één echte bron met link. Een chatgesprek telt niet als bron. Bij een mening is er geen fout antwoord, maar wel een zwak antwoord: een mening zonder argumenten levert weinig op.

# Vraag 1: waar komt REST vandaan? (research en mening)
Wie bedacht de term REST, in welk document en in welk jaar? Kies drie van de architecturale beperkingen (constraints) van REST en leg bij elke beperking uit waar je ze terugziet in jouw badgemanagement-API.

Eigen mening: zou je voor dit project ook GraphQL overwegen? Waarom wel of niet?

## Antwoord1:
De term Represential State Transfer (REST) werd bedacht door Roy Thomas Fielding in zijn Thesis 'Architectural styles and the design of network-based software architectures'. De thesis werd in 2000 gepubliceerd.

### 1. Stateless
Every request carries its own authentication and filter parameters, and the server keeps no client session state in memory or in the database between requests.
- **JWT creation instead of server sessions:** [auth.js](./api/middleware/auth.js#L4-L10) signs a self-contained JWT (`{ id, role }`, expiring in `1h`) via `createToken(user)`.

- **Per-request token extraction and verification:** [auth.js](./api/middleware/auth.js#L12-L77) reads the token from the `Authorization: Bearer <token>` header (or `token` cookie) on every protected request in `getToken(req)` and `auth(req, res, next)`, verifies it with `jwt.verify`, and populates `req.user` only for that single request.

- **Stateless login/logout:** [routes/auth.js](./api/routes/auth.js#L53-L83) returns `{ token }` on `POST /login` without storing a session record, and `POST /logout` only clears the cookie on the client (`res.clearCookie`) with no server-side session teardown.
- **Per-request filtering state:** Query parameters such as `companyId`, `status`, `type`, and `search` are passed and evaluated fresh on each call, for example in [badgeowners.js](./api/routes/badgeowners.js#L66-L121) and [locations.js](./api/routes/locations.js#L205-L242).

### 2. Client-Server
The backend handles data storage and business rules over a JSON HTTP interface, while the UI lives in a completely separate frontend application that can evolve independently.
- **Cross-origin decoupling:** [server.js](./api/server.js#L15-L18) enables `cors({ origin: process.env.CORS_ORIGIN, credentials: true })` and `express.json()` so an external client (configured in [.env.example](./api/.env.example#L10) as `CORS_ORIGIN=http://localhost:4200`) communicates purely via HTTP and JSON.

- **Server-only data persistence:** [db.js](./api/db.js#L3-L11) encapsulates the MySQL connection pool inside the server; clients only interact with HTTP endpoints and never touch the database directly.

- **JSON-only data responses (no server-rendered views):** Every API route returns JSON or empty status responses (e.g., `res.json(...)`, `res.status(201).json(...)`, `res.status(204).send()`), including the JSON 404 fallback in [server.js](./api/server.js#L30-L32).

### 3. Uniform Interface
Resources are exposed through consistent, noun-based URIs, manipulated with standard HTTP verbs, and answered with self-descriptive JSON payloads and standard HTTP status codes.
- **Resource-based URIs:** [server.js](./api/server.js#L23-L28) mounts plural resource paths (`/companies`, `/clients`, `/incidents`, plus `/datacenters`, `/halls`, `/server-rooms`, `/badgeowners`), with nested sub-resources like `/badgeowners/:id/status` and `/badgeowners/:id/access` in [badgeowners.js](./api/routes/badgeowners.js#L468-L641).

- **Standard HTTP methods:** Full CRUD mapping across routes such as [companies.js](./api/routes/companies.js#L25-L133) (`GET`, `POST`, `PUT`, `DELETE`) and partial updates with `PATCH` in [incidents.js](./api/routes/incidents.js#L71-L92) and [routes/auth.js](./api/routes/auth.js#L106-L183).

- **Consistent HTTP status codes and error format:** Endpoints return `200`, `201` (created), `204` (deleted / no content), `400` (validation error), `401` (unauthenticated), `403` (forbidden role in [auth.js](./api/middleware/auth.js#L79-L86)), and `404` (not found), while [errorHandler.js](./api/middleware/errorHandler.js#L1-L24) maps malformed JSON and MySQL errors uniformly to `400`, `409`, and `500` JSON responses.

Eigen mening (GraphQL):
De voordelen die GraphQL brengt

No. For this project, REST is the better fit.

Why REST works better here:
- **Your queries are already clean SQL joins:** Endpoints like `serverRoomSelectSql` in [locations.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/locations.js#L194-L203), `BADGEOWNER_SELECT` in [badgeowners.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L22-L30), and `INCIDENT_SELECT` in [incidents.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/incidents.js#L10-L17) fetch everything needed in a single MySQL query. GraphQL resolvers for nested types (`serverRoom -> hall -> datacenter -> company`) introduce the N+1 query problem, forcing you to add DataLoader just to match the efficiency you already have.
- **Role checks and company isolation stay explicit:** Every route declares its exact roles and tenant scope up front via `auth`, `requireRole(...)`, and `companyScope(req)` in [auth.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/middleware/auth.js#L64-L93). With a single `/graphql` endpoint, you must enforce those checks on every root query, mutation, and nested field resolver, which makes accidental data leaks across companies much easier to introduce.
- **The domain is standard CRUD with one frontend:** You have a small, stable schema, one Angular client (`CORS_ORIGIN=http://localhost:4200`), and a few specific actions like `/access-check` and `/login-cookie`. GraphQL pays off when multiple clients (web, mobile, external partners) need very different shapes from a deep graph or when stitching multiple backend services together.
- **Less overhead and clearer HTTP semantics:** You get native status codes (`201`, `204`, `401`, `403`, `404`, `409`), straightforward `httpOnly` cookie handling, and interactive Swagger docs from [openapi.yaml](file:///C:/Users/wesle/Downloads/wesleyVaes/api/public/openapi.yaml) without maintaining GraphQL schemas, resolvers, DataLoaders, and query-depth limits.

The only place GraphQL would have helped:
- Fetching a badgeowner together with their room access list (currently `GET /badgeowners/:id` plus `GET /badgeowners/:id/access`) or loading multiple dashboard widgets in a single HTTP request. If that ever becomes a bottleneck in REST, adding an optional `?include=access` parameter or one combined endpoint solves it with a fraction of the complexity.

Bronnen:
* https://readme.com/resources/the-history-of-rest-apis
* Fielding, R. T. (2000). Architectural styles and the design of network -based software architectures - Clarivate. Geraadpleegd op 9 december 2026, van https://www.proquest.com/openview/fc2d064044b971dda476dfb429a2b344/1?pq-origsite=gscholar&cbl=18750
* https://www.datacamp.com/tutorial/graphql-vs-rest?utm_cid=23552157103&utm_aid=188237542770&utm_campaign=230119_1-ps-other~dsa-tofu~data-eng_2-b2c_3-europe_4-prc_5-na_6-na_7-le_8-pdsh-go_9-nb-e_10-na_11-na&utm_loc=9197230-&utm_mtd=-c&utm_kw=&utm_source=google&utm_medium=paid_search&utm_content=ps-other~europe-en~dsa~tofu~tutorial~data-engineering&gad_source=1&gad_campaignid=23552157103&gbraid=0AAAAADQ9WsHFUnqLIC0SU_txu2EsE5Q2h&gclid=CjwKCAiAleTYBhA6EiwA9YSDKXhsYOdgZF4q5c3Iz0GklqVUFVbRy4bqRl8rI-C0VUagh_-q4MJ4ihoCMD4QAvD_BwE



# Vraag 2: methodes en statuscodes (feiten)
Welke HTTP-methodes zijn safe en welke zijn idempotent? Leg idempotent uit met een voorbeeld uit je eigen API: wat gebeurt er als dezelfde DELETE twee keer na elkaar binnenkomt?

Leg daarna het verschil uit tussen 401 en 403, en tussen 200, 201 en 204. Geef bij elke code een situatie uit het badgeapp applicatie.

Canceled list workspace files
Ran list top-level workspace folders
Killed task List workspace files
Ran list API route and middleware files
Analyzed server.js:L1-39
Analyzed auth.js:L1-93
Analyzed auth.js:L1-217
Analyzed badgeowners.js:L1-694
Analyzed incidents.js:L1-94
Analyzed companies.js:L1-135
Analyzed clients.js:L1-158
Analyzed locations.js:L1-336

### Safe en idempotente HTTP-methodes

- **Safe** (verandert geen toestand op de server, puur lezend): `GET`, `HEAD`, `OPTIONS`, `TRACE`.
- **Niet safe** (mag gegevens of servertoestand wijzigen): `POST`, `PUT`, `PATCH`, `DELETE`.
- **Idempotent** (een of meerdere keren exact hetzelfde request versturen levert dezelfde eindtoestand op de server op als na de eerste keer): alle safe methodes (`GET`, `HEAD`, `OPTIONS`, `TRACE`), plus `PUT` en `DELETE`.
- **Niet idempotent**: `POST` (elke call kan een nieuw record aanmaken) en volgens de HTTP-specificatie ook `PATCH` (niet gegarandeerd idempotent: een vaste statuswijziging zoals `PATCH /badgeowners/:id/status` is dat in de praktijk wel, maar een relatieve wijziging zoals een teller ophogen niet).

### Idempotentie met een voorbeeld uit de badgeapp API

Neem `DELETE /badgeowners/:id` in [badgeowners.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L496-L539) (hetzelfde geldt voor `DELETE /companies/:id` in [companies.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/companies.js#L121-L133)):

- **1e request (`DELETE /badgeowners/5`)**: de badgeowner bestaat. De API verwijdert het record uit `badgeowners` en het gekoppelde loginaccount uit `users`, commit de transactie en stuurt `204 No Content`. De eindtoestand op de server is dat badgeowner 5 niet meer bestaat.
- **2e request (`DELETE /badgeowners/5`)**: de `SELECT` vindt geen record meer. De API doet een rollback en stuurt `404 Not Found` (`{ error: 'Badgeowner niet gevonden' }`). De eindtoestand op de server is onveranderd: badgeowner 5 bestaat nog altijd niet.

Dat de tweede response een `404` is in plaats van `204` breekt de idempotentie niet. Idempotentie slaat op het **effect op de servertoestand**, niet op het terugkrijgen van dezelfde statuscode: of het verzoek nu een keer of vijf keer binnenkomt, badgeowner 5 is weg en verdere herhalingen veranderen niets meer aan de database.

*(Bij `DELETE /clients/:id` in [clients.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/clients.js#L140-L156) gebeurt een soft delete met `UPDATE users SET is_active = 0`. Ook daar blijft de eindtoestand bij herhaling gelijk: de client blijft inactief.)*

---

### Verschil tussen 401 en 403

- **401 Unauthorized (niet geauthenticeerd)**: de server weet niet wie de gebruiker is, of de aanmeldgegevens zijn ongeldig/verlopen.
  - **In de badgeapp**: een request naar `GET /badgeowners` zonder `Authorization: Bearer <token>` header en zonder geldige `token`-cookie, of met een verlopen JWT, wordt tegengehouden door de `auth`-middleware in [auth.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/middleware/auth.js#L64-L77) met `401` (`Authenticatie vereist`). Ook `POST /login` bij een fout wachtwoord of onbekend e-mailadres in [auth.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/auth.js#L53-L63) geeft `401`.
- **403 Forbidden (niet geautoriseerd)**: de gebruiker is wel geldig ingelogd, maar heeft niet de juiste rol of rechten voor de gevraagde actie.
  - **In de badgeapp**: een ingelogde `security`-medewerker roept `POST /badgeowners` aan, of een `client` probeert `DELETE /badgeowners/5` of `POST /companies` uit te voeren. De `requireRole`-middleware in [auth.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/middleware/auth.js#L79-L86) kent de gebruiker, maar weigert de actie met `403` (`Geen toegang voor deze rol`).

---

### Verschil tussen 200, 201 en 204

- **200 OK**: het request is geslaagd en de server stuurt gegevens terug in de response body (bij ophalen, controleren of bijwerken).
  - **In de badgeapp**: `GET /badgeowners` en `GET /badgeowners/:id` sturen `200` met de badgeownergegevens, `GET /access-check` stuurt `200` met `{ allowed, reason }`, en `PUT /badgeowners/:id` of `PATCH /badgeowners/:id/status` in [badgeowners.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L274-L494) stuurt `200` met het bijgewerkte record.
- **201 Created**: het request is geslaagd en heeft een **nieuwe resource** aangemaakt; de response bevat het nieuw aangemaakte object (inclusief het nieuwe `id`).
  - **In de badgeapp**: `POST /badgeowners` in [badgeowners.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L142-L272) maakt een nieuwe gebruiker en badgeowner aan en antwoordt met `201` plus het nieuwe badgeowner-object. Hetzelfde geldt voor `POST /incidents` ([incidents.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/incidents.js#L43-L69)) en `POST /companies` ([companies.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/companies.js#L65-L87)).
- **204 No Content**: het request is geslaagd, maar de server stuurt bewust een **lege response body** terug omdat er geen data teruggegeven hoeft te worden.
  - **In de badgeapp**: `DELETE /badgeowners/:id` ([badgeowners.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L496-L539)) stuurt `204` nadat de badgeowner verwijderd is. Ook `POST /logout` en `PATCH /me/password` in [auth.js](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/auth.js#L80-L83) (en [L185-L215](file:///c:/Users/wesle/Downloads/wesleyVaes/api/routes/auth.js#L185-L215)) antwoorden met `204` zonder body.



# Vraag 3: CORS (research en toepassing)
Je Angular-app op localhost:4200 krijgt een CORS-fout bij een request naar localhost:3000, terwijl hetzelfde request in Insomnia perfect werkt. Leg uit waarom.

Wat is een preflight-request, en waarom stuurt de browser er een vooraf bij je PATCH met een Authorization-header? Noem twee manieren om dit op te lossen tijdens de ontwikkeling en zeg welke je kiest als frontend en API later op hetzelfde domein draaien...

# Vraag 4: waar bewaar je het token? (research)
Veel tutorials en AI-assistenten bewaren een JWT gewoon in localStorage. Zoek op wat OWASP daarover zegt. Welk soort aanval maakt dit riskant, en hoe zou een aanvaller het token kunnen stelen?

Wat is het alternatief met een httpOnly-cookie, en welk nieuw risico moet je dan afdekken?