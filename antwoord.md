Open vragen (30 punten)
Beantwoord elke vraag in antwoorden.md in de root van je repository, in 150 à 250 woorden.

AI mag je gebruiken om te zoeken en bij te leren, maar het antwoord moet van jou zijn: controleer wat de AI beweert en vermeld minstens één echte bron met link. Een chatgesprek telt niet als bron. Bij een mening is er geen fout antwoord, maar wel een zwak antwoord: een mening zonder argumenten levert weinig op.

# Vraag 1: waar komt REST vandaan? (research en mening)
Wie bedacht de term REST, in welk document en in welk jaar? Kies drie van de architecturale beperkingen (constraints) van REST en leg bij elke beperking uit waar je ze terugziet in jouw badgemanagement-API.

Eigen mening: zou je voor dit project ook GraphQL overwegen? Waarom wel of niet?

## Antwoord1:
De term Represential State Transfer (REST) werd bedacht door Fielding, Roy Thomas in zijn Thesis 'Architectural styles and the design of network-based software architectures'. De thesis werd in 2000 gepubliceerd.

### 1. Stateless
Every request carries its own authentication and filter parameters, and the server keeps no client session state in memory or in the database between requests.
- **JWT creation instead of server sessions:** [auth.js](./wesleyVaes/api/middleware/auth.js#L4-L10) signs a self-contained JWT (`{ id, role }`, expiring in `1h`) via `createToken(user)`.
- **Per-request token extraction and verification:** [auth.js](./wesleyVaes/api/middleware/auth.js#L12-L77) reads the token from the `Authorization: Bearer <token>` header (or `token` cookie) on every protected request in `getToken(req)` and `auth(req, res, next)`, verifies it with `jwt.verify`, and populates `req.user` only for that single request.
- **Stateless login/logout:** [routes/auth.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/auth.js#L53-L83) returns `{ token }` on `POST /login` without storing a session record, and `POST /logout` only clears the cookie on the client (`res.clearCookie`) with no server-side session teardown.
- **Per-request filtering state:** Query parameters such as `companyId`, `status`, `type`, and `search` are passed and evaluated fresh on each call, for example in [badgeowners.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L66-L121) and [locations.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/locations.js#L205-L242).

### 2. Client-Server
The backend handles data storage and business rules over a JSON HTTP interface, while the UI lives in a completely separate frontend application that can evolve independently.
- **Cross-origin decoupling:** [server.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/server.js#L15-L18) enables `cors({ origin: process.env.CORS_ORIGIN, credentials: true })` and `express.json()` so an external client (configured in [.env.example](file:///C:/Users/wesle/Downloads/wesleyVaes/api/.env.example#L10) as `CORS_ORIGIN=http://localhost:4200`) communicates purely via HTTP and JSON.
- **Server-only data persistence:** [db.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/db.js#L3-L11) encapsulates the MySQL connection pool inside the server; clients only interact with HTTP endpoints and never touch the database directly.
- **JSON-only data responses (no server-rendered views):** Every API route returns JSON or empty status responses (e.g., `res.json(...)`, `res.status(201).json(...)`, `res.status(204).send()`), including the JSON 404 fallback in [server.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/server.js#L30-L32).

### 3. Uniform Interface
Resources are exposed through consistent, noun-based URIs, manipulated with standard HTTP verbs, and answered with self-descriptive JSON payloads and standard HTTP status codes.
- **Resource-based URIs:** [server.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/server.js#L23-L28) mounts plural resource paths (`/companies`, `/clients`, `/incidents`, plus `/datacenters`, `/halls`, `/server-rooms`, `/badgeowners`), with nested sub-resources like `/badgeowners/:id/status` and `/badgeowners/:id/access` in [badgeowners.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L468-L641).
- **Standard HTTP methods:** Full CRUD mapping across routes such as [companies.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/companies.js#L25-L133) (`GET`, `POST`, `PUT`, `DELETE`) and partial updates with `PATCH` in [incidents.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/incidents.js#L71-L92) and [routes/auth.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/auth.js#L106-L183).
- **Consistent HTTP status codes and error format:** Endpoints return `200`, `201` (created), `204` (deleted / no content), `400` (validation error), `401` (unauthenticated), `403` (forbidden role in [auth.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/middleware/auth.js#L79-L86)), and `404` (not found), while [errorHandler.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/middleware/errorHandler.js#L1-L24) maps malformed JSON and MySQL errors uniformly to `400`, `409`, and `500` JSON responses.

Eigen mening (GraphQL):


No. For this project, REST is the better fit.

Why REST works better here:
- **Your queries are already clean SQL joins:** Endpoints like `serverRoomSelectSql` in [locations.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/locations.js#L194-L203), `BADGEOWNER_SELECT` in [badgeowners.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/badgeowners.js#L22-L30), and `INCIDENT_SELECT` in [incidents.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/routes/incidents.js#L10-L17) fetch everything needed in a single MySQL query. GraphQL resolvers for nested types (`serverRoom -> hall -> datacenter -> company`) introduce the N+1 query problem, forcing you to add DataLoader just to match the efficiency you already have.
- **Role checks and company isolation stay explicit:** Every route declares its exact roles and tenant scope up front via `auth`, `requireRole(...)`, and `companyScope(req)` in [auth.js](file:///C:/Users/wesle/Downloads/wesleyVaes/api/middleware/auth.js#L64-L93). With a single `/graphql` endpoint, you must enforce those checks on every root query, mutation, and nested field resolver, which makes accidental data leaks across companies much easier to introduce.
- **The domain is standard CRUD with one frontend:** You have a small, stable schema, one Angular client (`CORS_ORIGIN=http://localhost:4200`), and a few specific actions like `/access-check` and `/login-cookie`. GraphQL pays off when multiple clients (web, mobile, external partners) need very different shapes from a deep graph or when stitching multiple backend services together.
- **Less overhead and clearer HTTP semantics:** You get native status codes (`201`, `204`, `401`, `403`, `404`, `409`), straightforward `httpOnly` cookie handling, and interactive Swagger docs from [openapi.yaml](file:///C:/Users/wesle/Downloads/wesleyVaes/api/public/openapi.yaml) without maintaining GraphQL schemas, resolvers, DataLoaders, and query-depth limits.

The only place GraphQL would have helped:
- Fetching a badgeowner together with their room access list (currently `GET /badgeowners/:id` plus `GET /badgeowners/:id/access`) or loading multiple dashboard widgets in a single HTTP request. If that ever becomes a bottleneck in REST, adding an optional `?include=access` parameter or one combined endpoint solves it with a fraction of the complexity.

Bronnen:
- https://readme.com/resources/the-history-of-rest-apis
- Fielding, R. T. (2000). Architectural styles and the design of network -based software architectures - Clarivate. Geraadpleegd op 9 december 2026, van https://www.proquest.com/openview/fc2d064044b971dda476dfb429a2b344/1?pq-origsite=gscholar&cbl=18750



# Vraag 2: methodes en statuscodes (feiten)
Welke HTTP-methodes zijn safe en welke zijn idempotent? Leg idempotent uit met een voorbeeld uit je eigen API: wat gebeurt er als dezelfde DELETE twee keer na elkaar binnenkomt?

Leg daarna het verschil uit tussen 401 en 403, en tussen 200, 201 en 204. Geef bij elke code een situatie uit het badgeapp applicatie.

# Vraag 3: CORS (research en toepassing)
Je Angular-app op localhost:4200 krijgt een CORS-fout bij een request naar localhost:3000, terwijl hetzelfde request in Insomnia perfect werkt. Leg uit waarom.

Wat is een preflight-request, en waarom stuurt de browser er een vooraf bij je PATCH met een Authorization-header? Noem twee manieren om dit op te lossen tijdens de ontwikkeling en zeg welke je kiest als frontend en API later op hetzelfde domein draaien...

# Vraag 4: waar bewaar je het token? (research)
Veel tutorials en AI-assistenten bewaren een JWT gewoon in localStorage. Zoek op wat OWASP daarover zegt. Welk soort aanval maakt dit riskant, en hoe zou een aanvaller het token kunnen stelen?

Wat is het alternatief met een httpOnly-cookie, en welk nieuw risico moet je dan afdekken?