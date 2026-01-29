# Svenska Vrakutforskaren (Swedish Shipwreck Explorer)

## Projektöversikt
Interaktiv React-webbapplikation för att utforska och dokumentera svenska skeppsvrak. Innehåller en interaktiv Leaflet-karta centrerad över Sverige med klickbara markörer som representerar historiska vrakplatser. Användare kan visa detaljerad information om varje vrak, lägga till personliga forskningsanteckningar, bifoga bilder och filtrera vrak baserat på dokumentationsstatus.

Applikationen har stöd för flera kartlager inklusive Lantmäteriet, djupkartor, navigationskartor, höjdkartor och satellitbilder.

## Teknikstack
- **Frontend Framework**: React 18.2.0
- **Build Tool**: Vite 5.0.0
- **Backend**: Node.js med Express 4.18.2
- **Databas**: PostgreSQL 15
- **Kartbibliotek**: Leaflet 1.9.4 (laddas via CDN), Leaflet.markercluster 1.5.3
- **Ikoner**: Lucide React 0.263.1
- **Styling**: Tailwind CSS utility classes
- **Kartkällor**: Lantmäteriet, OpenStreetMap, OpenSeaMap, ESRI
- **Betalningar**: Stripe API
- **Väderdata**: SMHI Open Data API
- **Deployment**: Docker & Docker Compose

## Huvudfunktioner

### Flera Kartlager
Applikationen stöder sex olika kartlager med enkel växling:

1. **Lantmäteriet Topografisk** (Standard svensk topografisk karta)
   - URL: Lantmäteriet WMTS-tjänst
   - Bäst för svensk terränginformation
   - Max zoom: 18

2. **Sjökort (Navigation)**
   - Kombinerar OpenStreetMap bas med OpenSeaMap navigationsöverlägg
   - Visar navigationsmärken, fyrar, djupmätningar
   - Idealisk för sjöfartsplanering
   - Max zoom: 18

3. **Djupkarta (Depth)**
   - Placeholder för framtida djupdataintegration
   - Max zoom: 15
   - Notering: Kräver anpassad datakälla

4. **Höjdkarta (Terrain)**
   - ESRI World Terrain Base
   - Visar topografisk relief och höjddata
   - Max zoom: 16

5. **Satellit**
   - ESRI World Imagery
   - Högupplösta satellitbilder
   - Max zoom: 18

6. **OpenStreetMap**
   - Standard OSM-kartlager
   - Community-driven kartdata
   - Max zoom: 19

### Kartlagerväxlare
- Flytande överlägg i kartvy (övre högra hörnet)
- Visar alla tillgängliga kartlager
- Aktiv layer markerad med orangefärgad accentfärg
- Byter kartunderlag dynamiskt utan att ladda om kartan

### Interaktiv Kartvy
- Riktig Leaflet-karta centrerad över Sverige (62.0°N, 15.0°E, zoomnivå 5)
- Valbara kartlager för olika användningsområden
- Anpassade orangefärgade cirkelmarkörer för varje vrak
- Klickbara markörer öppnar detaljerad sidopanel
- Popup-förhandsvisningar vid hover som visar vraknamn, år, djup och beskrivning
- Pan- och zoomnavigering med scrollhjulsstöd

### Listvy
- Alternativ vy som visar alla vrak som kort
- Visar vraknamn, år, djup, beskrivning
- Visuella indikatorer för vrak med anteckningar (färgad prick) och bilder (kameraemoji)
- Klicka på vilket kort som helst för att öppna detaljerad sidopanel
- Fungerar med filtreringssystem

### Detaljerad Sidopanel
- Öppnas vid val av vrak (klick på kartmarkör eller listobjekt)
- Visar omfattande vrakinformation:
  - Namn och år för förlisning
  - Koordinater med "kopiera till urklipp"-knapp
  - Djupinformation i meter
  - Fullständig beskrivning
  - Övrig/tilläggsinformation
- Användaranteckningssystem med lägg till/redigera-funktionalitet
- Bildbifogandekapacitet med uppladdning och radering
- Stängknapp återgår till kart-/listvy

### Filtreringssystem
- **Alla vrak**: Visa alla vrak i databasen
- **Med anteckningar**: Visa endast vrak som har användaranteckningar
- **Utan anteckningar**: Visa endast vrak som saknar användaranteckningar
- Filter appliceras på både kartmarkörer och listvy

### Temasystem
Fem distinkta färgteman med omedelbar växling:
1. **Ljust**: Rena vita, grå, blå accenter
2. **Mörkt**: Mörka grå, blå accenter, hög kontrast
3. **Solarized Light**: Varm krämfärgad bakgrund, dämpad cyan/gul palett
4. **Solarized Dark**: Mörk blågrå med klassiska Solarized-färger
5. **Gruvbox**: Varm mörk brun bakgrund, orange/gula accenter (standard)

Temadefinitioner lagras i centraliserat objekt med egenskaper:
- `bg`: Bakgrundsfärg
- `cardBg`: Kort/containerbakgrund
- `text`: Primär textfärg
- `textSecondary`: Sekundär/dämpad text
- `border`: Kantfärg
- `accent`: Accentfärg för markörer/prickar
- `button`: Primär knappstyling
- `buttonSecondary`: Sekundär knappstyling

### Datahantering
- PostgreSQL-databas för persistent datalagring
- RESTful API för frontend-backend-kommunikation
- Användarautentisering med JWT-tokens
- Varje vrakobjekt innehåller:
  - `id`: Unik identifierare (UUID)
  - `longitude`: Geografisk longitud
  - `latitude`: Geografisk latitud
  - `name`: Vraknamn
  - `year`: År för förlisning
  - `description`: Historisk beskrivning
  - `miscellaneous`: Ytterligare information
  - `depth`: Djup i meter
  - `visibility`: Synlighetsnivå (public, group, private)
  - `external_images`: JSONB array av externa bildlänkar
  - `documentation_links`: JSONB array av dokumentationslänkar
- Användaranteckningar lagras separat i `notes`-tabellen
- Bilder lagras på filsystem med referenser i `images`-tabellen

### Bildhantering
- Filuppladdning via dold input utlöst av knapp
- Multipart/form-data uppladdning till server
- Bilder lagras på server filsystem i `/uploads/images/`
- Metadata lagras i PostgreSQL `images`-tabellen
- Rutnätsvisning (2 kolumner) i sidopanel
- Hover-för-att-visa raderingsknapp för varje bild
- Stöder PNG, JPG, GIF, WebP (max 10MB per fil)
- Externa bildlänkar kan också läggas till från URL

## Exempeldata
Applikationen inkluderar 5 historiskt baserade svenska skeppsvrak:

1. **Vasa** (1628) - Stockholms hamn (59.3293°N, 18.0686°E)
   - Berömt krigsfartyg, sjönk på jungfruresa
   - Nu på museum
   - Djup: 32m

2. **Kronan** (1676) - Utanför Öland (57.7089°N, 11.9746°E)
   - Exploderade under Slaget vid Öland
   - Ett av tidens största krigsfartyg
   - Djup: 26m

3. **Sveaborg** (1742) - Utanför Gotland (58.5877°N, 16.1829°E)
   - Handelsfartyg förlorat i hårt väder
   - Last: järn och koppar
   - Djup: 45m

4. **Baltic Star** (1892) - Skärgården (60.1282°N, 19.5426°E)
   - Ångfraktare som träffade klippor
   - Välbevarat träskrov
   - Djup: 18m

5. **Malmö Trader** (1943) - Utanför Malmö (56.8770°N, 14.1618°E)
   - WWII-lastfartyg sänkt av mina
   - Populär dykplats
   - Djup: 22m

## Arkitektur & Implementeringsdetaljer

### Backend-arkitektur
- **Express-server** (`server/index.js`): RESTful API-endpoints för alla operationer
- **Repository-mönster**: Datåtkomstlager för varje entitet (wrecks, users, notes, groups, images, routes, weather)
- **Databaskoppling**: PostgreSQL via `pg`-biblioteket med connection pooling
- **Middleware**: Cookie-parser, CORS, JWT-validering, Multer för filuppladdningar
- **Tjänster**: Stripe-integration för betalningar, SMHI för väderdata, GPX-parsning/generering
- **Säkerhet**: Bcrypt för lösenordshashning, JWT för sessions, input-validering

### Komponentstruktur
Single-file-komponent (`src/App.jsx`) exporterad som standard.
Innehåller nästlade funktionella komponenter definierade inom:
- `MapView`: Leaflet-kartinitiering, markörhantering och markerkluster
- `ListView`: Kortbaserad vraklista
- `Sidebar`: Detaljerad information och redigeringsgränssnitt

Huvudkomponent `ShipwreckExplorer` hanterar allt state och renderar header, vyväxlare och villkorligt renderat innehåll.

### Kartlagersystem
- Centraliserad `mapLayers`-konfiguration med alla kartlager
- Varje lager definierar: namn, URL, attribution, maxZoom
- Navigation-lager använder overlay-mönster (baslager + överlägg)
- Dynamisk lagerväxling utan kartåterskapning
- Layer selector UI renderas som flytande överlägg på kartan

### Leaflet-integrationsstrategi
- Dynamisk CDN-laddning med Promise-baserad sekvensering
- CSS laddas före JS för att säkerställa korrekt styling
- `leafletLoaded`-state flag förhindrar för tidig initiering
- Laddningsspinner visas tills Leaflet är redo
- Kartinstans lagras i ref för att förhindra återinitiering
- `invalidateSize()` anropas efter montering för att fixa renderingsproblem
- Ordentlig städning vid komponentavmontering

### State Management-mönster
- Huvudapplikationsstatus i föräldrakomponent
- Props drilling till barnkomponenter
- Markörklickhanterare utlöser statusuppdateringar
- Filterändringar orsakar komponentåterrendering med ny data
- Kartlagerväxlingar utlöser kartlageruppdateringar

### Markörhantering
- Markörer lagras i ref-array för städning
- Återskapas när `filteredWrecks` ändras
- Varje markör har klickhändelse bunden till `handleWreckClick`
- Anpassad divIcon för konsekvent styling över teman
- Popup bunden med HTML-mallsträng inklusive djupinformation

### Autentisering & Auktorisering
- **Användarregistrering och inloggning**: Email/lösenord med bcrypt-hashning
- **JWT-tokens**: HTTP-only cookies för sessionshantering (24-timmars utgång)
- **Gruppfunktionalitet**: Användare kan skapa och gå med i grupper för delad tillgång
- **Synlighetsnivåer för vrak**:
  - `public`: Synliga för alla användare
  - `group`: Synliga endast för gruppmedlemmar
  - `private`: Synliga endast för ägaren
- **Åtkomstskontroll**: Backend validerar JWT och kontrollerar behörigheter för varje förfrågan
- **Premium-funktioner**: Vissa funktioner kräver aktiv Premium-prenumeration

### Betalningssystem
- **Stripe-integration**: Säker betalningshantering för Premium-prenumerationer
- **Prenumerationstyper**:
  - Free: Grundläggande tillgång till publika vrak
  - Premium: Full tillgång inklusive privata vrak, gruppfunktioner, ruttplanering, export
- **Återkommande betalningar**: Månatliga prenumerationer via Stripe Subscriptions
- **Webhook-hantering**: Server hanterar Stripe-webhooks för prenumerationsstatus
- **Säker betalning**: PCI-kompatibel via Stripe, inga kortuppgifter lagras på servern

### Datapersistens
- **PostgreSQL-databas**: Fullständig relationsdatabas för all applikationsdata
- **Tabellschema**:
  - `users`: Användarautentisering och profiler
  - `wrecks`: Vrakdata med koordinater, beskrivningar och metadata
  - `notes`: Användaranteckningar kopplade till vrak
  - `images`: Bildmetadata med filsystemreferenser
  - `groups`: Gruppinformation och medlemskap
  - `payments`: Betalningshistorik och prenumerationsstatus
  - `route_plans`: Användardefinierade dykrutter
  - `weather_cache`: Cachad väderdata från SMHI (15-minuters TTL)
- **Indexering**: Optimerade index för geospatiala frågor och användarfiltrering
- **Migrationer**: SQL-migrationsfiler i `database/init/` för schemainställning

### GPX Import/Export
- **Import från GPX 1.1-filer**: Användare kan importera waypoints från GPX-filer
- **Validering**: Strikt GPX-schemavalidering med detaljerade felmeddelanden
- **Koordinatparsning**: Extraherar lat/lon, namn, djup och beskrivningar från waypoints
- **Massimport**: Stöd för import av flera vrak samtidigt
- **Export till GPX**: Exportera valda vrak eller färdiga rutter som GPX-filer för GPS-enheter
- **Formatstöd**: Kompatibelt med Garmin, Magellan och andra GPS-enheter

### Väder- och tidvattenintegration
- **SMHI Open Data API**: Gratis svensk meteorologisk och oceanografisk data
- **Väderprognos**: Aktuell temperatur, vindhastighet, vindriktning och sikt
- **Tidvattneninformation**: Vattennivå från närmaste mätstation
- **Cachning**: 15-minuters cache för väder, 24-timmars för tidvatten
- **Geografisk sökning**: Automatisk sökning av närmaste väder-/tidvattenstation
- **Visuell presentation**: Väderikoner och färgkodade varningar i sidopanelen

### Ruttplanering
- **Multi-vrak-rutt**: Välj flera vrak och skapa en dykrutt
- **Distansberäkning**: Automatisk beräkning av total distans mellan waypoints
- **Vägpunktsoptimering**: Nearest-neighbor-algoritm för optimal ruttordning
- **Visuell återkoppling**: Leaflet-polyline visar rutten på kartan
- **Spara och dela**: Rutter sparas i databasen och kan delas med grupper
- **GPX-export**: Exportera rutt som GPX-fil för användning i GPS-enheter

### Markerkluster
- **Leaflet.markercluster**: Automatisk gruppering av markörer vid låga zoomnivåer
- **Zoomtröskelvärde**: Cluster upp till zoom 10 (land/region-vy), expandera därefter
- **Anpassad styling**: Orange kluster som matchar applikationstema
- **Prestanda**: Hanterar 1000+ vrak utan merkbar fördröjning
- **Klickhantering**: Klicka på kluster för att zooma in, klicka på markör för detaljer

### Dykcertifieringskrav
- **Djupbaserad beräkning**: Automatisk certifieringsnivå baserad på vrakdjup
- **Certifieringsnivåer**:
  - Open Water (<18m): Grön indikator
  - Advanced (18-30m): Gul indikator med varning
  - Deep Diver (30-40m): Orange indikator med dubbel varning
  - Technical (>40m): Röd indikator med restriktion
- **Visuella indikatorer**: Färgkodade badges och ikoner i vrakdetaljer
- **Utbildningsinformation**: Länkar till certifieringsorganisationer

### Lokalisering
- Hela användargränssnittet på svenska
- Svenska kartlagersnamn
- Svenska UI-element och etiketter
- Svenskspråkig dokumentation i kommentarer

### Kända begränsningar
- Kartplattor kräver internetanslutning
- Single-page-applikation, ingen routing
- Djupkarta är placeholder (kräver anpassad datakälla)
- SMHI API begränsad till svenska vatten
- Väderdata kan vara upp till 15 minuter gamla (caching)
- Filuppladdningar begränsade till 10MB per fil
- Tidvattenstationer är hårdkodade för större svenska kustkonturer
- Ruttoptimering använder enkel nearest-neighbor (inte TSP-optimal)

## Installation & Setup

### Docker-deployment (Rekommenderat)

```bash
# Navigera till projektkatalog
cd /home/xyzzy/shipwrecks.se

# Bygg och starta alla tjänster
docker-compose up -d

# Visa loggar
docker-compose logs -f

# Stoppa tjänster
docker-compose down
```

Docker Compose konfigurerar:
- **PostgreSQL-databas** på port 5432
- **Express backend-server** på port 3001
- **Vite frontend dev-server** på port 3000
- Automatisk databaskonfiguration med migrationer
- Persistent datalagring via Docker-volymer

### Manuell installation

```bash
# Navigera till projektkatalog
cd /home/xyzzy/shipwrecks.se

# Installera frontend-beroenden
npm install

# Installera backend-beroenden
cd server
npm install
cd ..

# Konfigurera PostgreSQL
# Se database/init/*.sql för schema

# Starta backend-server
cd server
npm start

# Starta frontend i separat terminal
npm run dev
```

### Miljövariabler
Skapa `.env`-fil i `/server/` med:
```
DATABASE_URL=postgresql://user:password@localhost:5432/shipwrecks
JWT_SECRET=your-secret-key-here
STRIPE_SECRET_KEY=sk_test_your_stripe_key
PORT=3001
```

## Utvecklingsserver
- Frontend standardport: 3000
- Backend standardport: 3001
- Hot module replacement aktiverat för frontend
- Nodemon för automatisk backend-omstart

## Filstruktur
```
/home/xyzzy/shipwrecks.se/
├── index.html                    # HTML-startpunkt
├── package.json                  # Frontend-beroenden och skript
├── vite.config.js                # Vite-konfiguration
├── docker-compose.yml            # Docker-tjänstekonfiguration
├── Project.md                    # Denna fil
├── src/
│   ├── main.jsx                  # React app monteringspunkt
│   ├── index.css                 # Globala stilar
│   ├── App.jsx                   # Huvudapplikationskomponent
│   └── styles/
│       └── print.css             # Utskriftsstilar
├── server/
│   ├── index.js                  # Express server och API-routes
│   ├── package.json              # Backend-beroenden
│   ├── db.js                     # PostgreSQL-anslutningskonfiguration
│   ├── gpx.js                    # GPX-parsning och -generering
│   ├── repositories/             # Datåtkomstlager
│   │   ├── wrecks.js
│   │   ├── users.js
│   │   ├── notes.js
│   │   ├── images.js
│   │   ├── groups.js
│   │   ├── payments.js
│   │   ├── weather.js
│   │   └── routes.js
│   └── services/
│       ├── stripe.js             # Stripe-integration
│       └── weather.js            # SMHI API-klient
├── database/
│   └── init/
│       ├── 01-schema.sql         # Databasschemadefinitioner
│       ├── 02-seed.sql           # Exempeldata
│       └── 03-features.sql       # Ytterligare funktionsschema
└── uploads/
    ├── images/                   # Uppladdade bilder
    └── gpx/                      # Temporära GPX-filer
```

## Implementerade funktioner (Nyligen tillagda)
- ✅ PostgreSQL-databasintegration med fullständigt schema
- ✅ Användarautentisering och auktorisering med JWT
- ✅ Gruppfunktionalitet för delad tillgång till vrak
- ✅ Stripe-betalningsintegration för Premium-prenumerationer
- ✅ GPX-import och -export med validering
- ✅ Markerkluster för bättre kartprestanda
- ✅ SMHI-väderintegration med caching
- ✅ Tidvatteninformation från SMHI
- ✅ Dykcertifieringskrav baserat på djup
- ✅ Ruttplanering med optimering och GPX-export
- ✅ Externa bilder och dokumentationslänkar
- ✅ Utskrift/PDF-export av vrakrapporter
- ✅ Docker Compose-deployment

## Framtida förbättringsmöjligheter
- Sök/filtrera efter vraknamn eller år i realtid
- Verklig djupdataintegration från svenska myndigheter
- Integration med maritima arkeologidatabaser
- Flerspråksstöd (svenska/engelska UI-växlare)
- Community-funktioner (dela vrak, recensioner, kommentarer)
- Mobil app-version (React Native)
- Offline-kartcachning med Service Workers
- GPS-positionsspårning för aktiv navigation
- Augmented reality-vrakvisualisering
- Avancerad ruttoptimering (TSP-solver)
- Integrationmed dykklubb-databaser
- Export till fler format (KML, GeoJSON)
- Push-notiser för väderändringar
- Dykloggbok-funktionalitet
- 3D-vrakmodeller och virtuella turer

## Webbläsarkompatibilitet
- Moderna webbläsare med ES6+-stöd
- Kräver JavaScript aktiverat
- Clipboard API för koordinatkopiering
- FileReader API för bilduppladdningar
- Geolocation API används ej (fasta koordinater)

## Källor & Attribution
- Lantmäteriet: © Lantmäteriet - Svensk topografisk kartdata
- OpenStreetMap: © OpenStreetMap-bidragsgivare
- OpenSeaMap: © OpenSeaMap-bidragsgivare - Nautisk data
- ESRI: © ESRI - Satellit- och terrängdata
- Kartbibliotek: Leaflet
- Ikoner: Lucide React
- Historisk vrakinformation: Baserad på svensk maritim historia

## API-nycklar och autentisering
**Obs**: Lantmäteriets WMTS-tjänst kräver vanligtvis API-nyckel för produktionsanvändning. Den URL som används i denna applikation är för demonstrationssyften. För produktionsanvändning:

1. Registrera på [Lantmäteriets utvecklarportal](https://www.lantmateriet.se/sv/Kartor-och-geografisk-information/geodatatjanster/)
2. Skaffa API-nyckel
3. Uppdatera `mapLayers.lantmateriet.url` med din nyckel

Alternativt, använd OpenStreetMap-lagret som standard för offentlig användning utan API-nyckelkrav.

## Licens
Detta är ett utbildnings-/demonstrationsprojekt. För produktionsanvändning, säkerställ efterlevnad av alla kartdataleverantörers användarvillkor och licenser.
