Open vragen (30 punten)
Beantwoord elke vraag in antwoorden.md in de root van je repository, in 150 à 250 woorden.

AI mag je gebruiken om te zoeken en bij te leren, maar het antwoord moet van jou zijn: controleer wat de AI beweert en vermeld minstens één echte bron met link. Een chatgesprek telt niet als bron. Bij een mening is er geen fout antwoord, maar wel een zwak antwoord: een mening zonder argumenten levert weinig op.

# Vraag 1: waar komt REST vandaan? (research en mening)
Wie bedacht de term REST, in welk document en in welk jaar? Kies drie van de architecturale beperkingen (constraints) van REST en leg bij elke beperking uit waar je ze terugziet in jouw badgemanagement-API.

Eigen mening: zou je voor dit project ook GraphQL overwegen? Waarom wel of niet?

## Antwoord1:
De term Represential State Transfer (REST) werd bedacht door Roy Thomas Fielding in zijn Thesis 'Architectural styles and the design of network-based software architectures'. De thesis werd in 2000 gepubliceerd.

### 1. Stateless
Elke request bevat de benodigde authenticatie- en filtergegevens. De server bewaart geen sessiestaat.
- [auth.js](./api/middleware/auth.js#L4-L77) maakt een JWT met `{ id, role }` en controleert deze bij elke beschermde request.
- `POST /login` retourneert het token; `POST /logout` verwijdert alleen de cookie.
- Filters zoals `companyId`, `status` en `search` worden per request meegegeven.

### 2. Client-Server
Angular handelt de gebruikersinterface af; Express verwerkt gegevens en MySQL op de server. De frontend communiceert via JSON en HTTP. CORS en databasepools houden deze lagen gescheiden.

### 3. Uniform Interface
Resources hebben duidelijke URI's en standaard HTTP-methodes:
- `/companies`, `/badgeowners` en `/incidents` gebruiken `GET`, `POST`, `PUT`, `PATCH` of `DELETE`.
- Responses bevatten JSON en consistente statuscodes zoals `200`, `201`, `204`, `400`, `401`, `403` en `404`.

Eigen mening (GraphQL):
Voor deze applicatie werkt REST beter. De applicatie werkt met CRUD (Create, Read, Update & Delete). De SQL-queries werken via joins en halen zo de juiste data op.
GraphQL zou beter zijn als er meerdere clients of andere rollen andere data nodig hebben. Of als er meerdere bronnen achter een API wilt opstellen.

Bronnen:
* https://readme.com/resources/the-history-of-rest-apis
* Fielding, R. T. (2000). Architectural styles and the design of network -based software architectures - Clarivate. Geraadpleegd op 9 december 2026, van https://www.proquest.com/openview/fc2d064044b971dda476dfb429a2b344/1?pq-origsite=gscholar&cbl=18750
* https://www.datacamp.com/tutorial/graphql-vs-rest?utm_cid=23552157103&utm_aid=188237542770&utm_campaign=230119_1-ps-other~dsa-tofu~data-eng_2-b2c_3-europe_4-prc_5-na_6-na_7-le_8-pdsh-go_9-nb-e_10-na_11-na&utm_loc=9197230-&utm_mtd=-c&utm_kw=&utm_source=google&utm_medium=paid_search&utm_content=ps-other~europe-en~dsa~tofu~tutorial~data-engineering&gad_source=1&gad_campaignid=23552157103&gbraid=0AAAAADQ9WsHFUnqLIC0SU_txu2EsE5Q2h&gclid=CjwKCAiAleTYBhA6EiwA9YSDKXhsYOdgZF4q5c3Iz0GklqVUFVbRy4bqRl8rI-C0VUagh_-q4MJ4ihoCMD4QAvD_BwE

# Vraag 2: methodes en statuscodes (feiten)
Welke HTTP-methodes zijn safe en welke zijn idempotent? Leg idempotent uit met een voorbeeld uit je eigen API: wat gebeurt er als dezelfde DELETE twee keer na elkaar binnenkomt?

Leg daarna het verschil uit tussen 401 en 403, en tussen 200, 201 en 204. Geef bij elke code een situatie uit het badgeapp applicatie.

## Antwoord2:
### Safe en idempotente HTTP-methodes

- **Safe** (verandert geen toestand op de server, puur lezend): `GET`, `HEAD`, `OPTIONS`, `TRACE`.
- **Niet safe** (mag gegevens of servertoestand wijzigen): `POST`, `PUT`, `PATCH`, `DELETE`.
- **Idempotent** (een of meerdere keren exact hetzelfde request versturen levert dezelfde eindtoestand op de server op als na de eerste keer): alle safe methodes (`GET`, `HEAD`, `OPTIONS`, `TRACE`), plus `PUT` en `DELETE`.
- **Niet idempotent**: `POST` (elke call kan een nieuw record aanmaken) en volgens de HTTP-specificatie ook `PATCH` (niet gegarandeerd idempotent: een vaste statuswijziging zoals `PATCH /badgeowners/:id/status` is dat in de praktijk wel, maar een relatieve wijziging zoals een teller ophogen niet).

### Idempotentie met een voorbeeld uit de badgeapp API

Neem `DELETE /badgeowners/:id` in [badgeowners.js](./api/routes/badgeowners.js#L496-L539) (hetzelfde geldt voor `DELETE /companies/:id` in [companies.js](./api/routes/companies.js#L121-L133)):

- **1e request (`DELETE /badgeowners/5`)**: de badgeowner bestaat. De API verwijdert het record uit `badgeowners` en het gekoppelde loginaccount uit `users`, commit de transactie en stuurt `204 No Content`. De eindtoestand op de server is dat badgeowner 5 niet meer bestaat.
- **2e request (`DELETE /badgeowners/5`)**: de `SELECT` vindt geen record meer. De API doet een rollback en stuurt `404 Not Found` (`{ error: 'Badgeowner niet gevonden' }`). De eindtoestand op de server is onveranderd: badgeowner 5 bestaat nog altijd niet.

Dat de tweede response een `404` is in plaats van `204` breekt de idempotentie niet. Idempotentie slaat op het **effect op de servertoestand**, niet op het terugkrijgen van dezelfde statuscode: of het verzoek nu een keer of vijf keer binnenkomt, badgeowner 5 is weg en verdere herhalingen veranderen niets meer aan de database.

*(Bij `DELETE /clients/:id` in [clients.js](./api/routes/clients.js#L140-L156) gebeurt een soft delete met `UPDATE users SET is_active = 0`. Ook daar blijft de eindtoestand bij herhaling gelijk: de client blijft inactief.)*

---

### Verschil tussen 401 en 403

- **401 Unauthorized (niet geauthenticeerd)**: de server weet niet wie de gebruiker is, of de aanmeldgegevens zijn ongeldig/verlopen.
  - **In de badgeapp**: een request naar `GET /badgeowners` zonder `Authorization: Bearer <token>` header en zonder geldige `token`-cookie, of met een verlopen JWT, wordt tegengehouden door de `auth`-middleware in [auth.js](./api/middleware/auth.js#L64-L77) met `401` (`Authenticatie vereist`). Ook `POST /login` bij een fout wachtwoord of onbekend e-mailadres in [auth.js](./api/routes/auth.js#L53-L63) geeft `401`.
- **403 Forbidden (niet geautoriseerd)**: de gebruiker is wel geldig ingelogd, maar heeft niet de juiste rol of rechten voor de gevraagde actie.
  - **In de badgeapp**: een ingelogde `security`-medewerker roept `POST /badgeowners` aan, of een `client` probeert `DELETE /badgeowners/5` of `POST /companies` uit te voeren. De `requireRole`-middleware in [auth.js](./api/middleware/auth.js#L79-L86) kent de gebruiker, maar weigert de actie met `403` (`Geen toegang voor deze rol`).

---

### Verschil tussen 200, 201 en 204

- **200 OK**: het request is geslaagd en de server stuurt gegevens terug in de response body (bij ophalen, controleren of bijwerken).
  - **In de badgeapp**: `GET /badgeowners` en `GET /badgeowners/:id` sturen `200` met de badgeownergegevens, `GET /access-check` stuurt `200` met `{ allowed, reason }`, en `PUT /badgeowners/:id` of `PATCH /badgeowners/:id/status` in [badgeowners.js](./api/routes/badgeowners.js#L274-L494) stuurt `200` met het bijgewerkte record.
- **201 Created**: het request is geslaagd en heeft een **nieuwe resource** aangemaakt; de response bevat het nieuw aangemaakte object (inclusief het nieuwe `id`).
  - **In de badgeapp**: `POST /badgeowners` in [badgeowners.js](./api/routes/badgeowners.js#L142-L272) maakt een nieuwe gebruiker en badgeowner aan en antwoordt met `201` plus het nieuwe badgeowner-object. Hetzelfde geldt voor `POST /incidents` ([incidents.js](./api/routes/incidents.js#L43-L69)) en `POST /companies` ([companies.js](./api/routes/companies.js#L65-L87)).
- **204 No Content**: het request is geslaagd, maar de server stuurt bewust een **lege response body** terug omdat er geen data teruggegeven hoeft te worden.
  - **In de badgeapp**: `DELETE /badgeowners/:id` ([badgeowners.js](./api/routes/badgeowners.js#L496-L539)) stuurt `204` nadat de badgeowner verwijderd is. Ook `POST /logout` en `PATCH /me/password` in [auth.js](./api/routes/auth.js#L80-L83) (en [L185-L215](./api/routes/auth.js#L185-L215)) antwoorden met `204` zonder body.

Bronnen:
* https://developer.mozilla.org/en-US/docs/Glossary/Idempotent
* https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP
* https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401
* https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403
* https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/200
* https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/201

# Vraag 3: CORS (research en toepassing)
Je Angular-app op localhost:4200 krijgt een CORS-fout bij een request naar localhost:3000, terwijl hetzelfde request in Insomnia perfect werkt. Leg uit waarom.

Wat is een preflight-request, en waarom stuurt de browser er een vooraf bij je PATCH met een Authorization-header? Noem twee manieren om dit op te lossen tijdens de ontwikkeling en zeg welke je kiest als frontend en API later op hetzelfde domein draaien...

## Antwoord3:
CORS wordt alleen door webbrowsers afgedwongen. Omdat poort 4200 en poort 3000 verschillen, ziet de browser het request als cross-origin en blokkeert het antwoord zolang de API geen toestemming geeft via de juiste headers. 
Insomnia is een losse HTTP-client en controleert daar niet op. 
Bij een PATCH-request met een Authorization-header stuurt de browser eerst een automatisch OPTIONS-request (preflight) om na te gaan of die methode en header toegestaan zijn, omdat PATCH data aanpast en Authorization geen standaard veilige header is. 
Tijdens development kun je dit oplossen door CORS-headers in te stellen op je backend of door een proxy in Angular (proxy.conf.json) te gebruiken die verkeer doorstuurt naar poort 3000. Als frontend en API later op hetzelfde domein draaien, kies je voor de Angular-proxy. 
Zo boots je lokaal dezelfde situatie na als in productie en hoef je geen tijdelijke CORS-regels in je backend te bouwen.

Bronnen:
* https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
* https://www.webcraft.tw/articles/cross-origin-requests
* https://angular.dev/tools/cli/serve

# Vraag 4: waar bewaar je het token? (research)
Veel tutorials en AI-assistenten bewaren een JWT gewoon in localStorage. Zoek op wat OWASP daarover zegt. Welk soort aanval maakt dit riskant, en hoe zou een aanvaller het token kunnen stelen?

Wat is het alternatief met een httpOnly-cookie, en welk nieuw risico moet je dan afdekken?

## Antwoord4:
OWASP raadt in de HTML5 Security Cheat Sheet af om een JWT in localStorage te bewaren, omdat elke JavaScript-code op jouw pagina daar zomaar bij kan.
Bij een XSS-aanval (Cross-Site Scripting), bijvoorbeeld via een onbeveiligd invoerveld of een gehackt extern script, kan een aanvaller met een simpele regel code het token uit localStorage lezen en doorsturen naar zijn eigen server. 
Het betere alternatief is om het token vanuit de backend in een httpOnly-cookie met de Secure-vlag te plaatsen, zodat JavaScript er niet meer bij kan. Omdat een browser cookies automatisch meestuurt bij elk verzoek, loop je dan wel risico op CSRF (Cross-Site Request Forgery), waarbij een kwaadaardige site stiekem acties uitvoert namens de ingelogde gebruiker. 
Dat vang je op door SameSite=Strict of Lax in te stellen op de cookie, de Origin-header te controleren en een CSRF-token mee te sturen bij schrijfacties.

Bronnen:
* https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
* https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html
* https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
* https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html