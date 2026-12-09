Open vragen (30 punten)
Beantwoord elke vraag in antwoorden.md in de root van je repository, in 150 à 250 woorden.

AI mag je gebruiken om te zoeken en bij te leren, maar het antwoord moet van jou zijn: controleer wat de AI beweert en vermeld minstens één echte bron met link. Een chatgesprek telt niet als bron. Bij een mening is er geen fout antwoord, maar wel een zwak antwoord: een mening zonder argumenten levert weinig op.

# Vraag 1: waar komt REST vandaan? (research en mening)
Wie bedacht de term REST, in welk document en in welk jaar? Kies drie van de architecturale beperkingen (constraints) van REST en leg bij elke beperking uit waar je ze terugziet in jouw badgemanagement-API.

Eigen mening: zou je voor dit project ook GraphQL overwegen? Waarom wel of niet?

## Antwoord1:
De term Represential State Transfer (REST) werd bedacht door Fielding, Roy Thomas in zijn Thesis 'Architectural styles and the design of network-based software architectures'. De thesis werd in 2000 gepubliceerd.

* Layered System: Allows intermediaries (like load balancers, caches, or API gateways) between the client and server without the client needing to know.

* Stateless: Every request must contain all information needed to process it; the server doesn't store client session state between requests.

* Client-Server: Separates the user interface/client from data storage/server so each can evolve independently.



Eigen mening (GraphQL):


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