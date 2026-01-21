# Svenska Vrakutforskaren (Swedish Shipwreck Explorer)

## Projektöversikt
Interaktiv React-webbapplikation för att utforska och dokumentera svenska skeppsvrak. Innehåller en interaktiv Leaflet-karta centrerad över Sverige med klickbara markörer som representerar historiska vrakplatser. Användare kan visa detaljerad information om varje vrak, lägga till personliga forskningsanteckningar, bifoga bilder och filtrera vrak baserat på dokumentationsstatus.

Applikationen har stöd för flera kartlager inklusive Lantmäteriet, djupkartor, navigationskartor, höjdkartor och satellitbilder.

## Teknikstack
- **Frontend Framework**: React 18.2.0
- **Build Tool**: Vite 5.0.0
- **Kartbibliotek**: Leaflet 1.9.4 (laddas via CDN)
- **Ikoner**: Lucide React 0.263.1
- **Styling**: Tailwind CSS utility classes
- **Kartkällor**: Lantmäteriet, OpenStreetMap, OpenSeaMap, ESRI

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
- Minnesbaserad tillståndshantering (React useState)
- Användaranteckningar och bilder persisterar under sessionen
- Varje vrakobjekt innehåller:
  - `id`: Unik identifierare
  - `longitude`: Geografisk longitud
  - `latitude`: Geografisk latitud
  - `name`: Vraknamn
  - `year`: År för förlisning
  - `description`: Historisk beskrivning
  - `miscellaneous`: Ytterligare information
  - `depth`: Djup i meter
  - `userNote`: Användaranteckningar (sträng)
  - `images`: Array av bifogade bilder (base64-kodade)

### Bildhantering
- Filuppladdning via dold input utlöst av knapp
- FileReader API konverterar bilder till base64 data-URLer
- Bilder lagras i vrakobjekt med unikt ID och filnamn
- Rutnätsvisning (2 kolumner) i sidopanel
- Hover-för-att-visa raderingsknapp för varje bild
- Stöder alla standardbildformat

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

### Komponentstruktur
Single-file-komponent (`src/App.jsx`) exporterad som standard.
Innehåller nästlade funktionella komponenter definierade inom:
- `MapView`: Leaflet-kartinitiering och markörhantering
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

### Lokalisering
- Hela användargränssnittet på svenska
- Svenska kartlagersnamn
- Svenska UI-element och etiketter
- Svenskspråkig dokumentation i kommentarer

### Kända begränsningar
- Data persisterar inte mellan sessioner (endast i minnet)
- Base64-bildkodning ökar minnesanvändning
- Kartplattor kräver internetanslutning
- Single-page-applikation, ingen routing
- Ingen backend/databasintegration
- Filterlogik körs vid varje rendering
- Djupkarta är placeholder (kräver anpassad datakälla)

## Installation & Setup

```bash
# Navigera till projektkatalog
cd Y:\shipwreck

# Installera beroenden
npm install

# Kör utvecklingsserver
npm run dev

# Bygg för produktion
npm run build

# Förhandsgranska produktionsbygge
npm run preview
```

## Utvecklingsserver
- Standardport: 3000
- Öppnar webbläsare automatiskt vid start
- Hot module replacement aktiverat

## Filstruktur
```
Y:\shipwreck/
├── index.html          # HTML-startpunkt
├── package.json        # Beroenden och skript
├── vite.config.js      # Vite-konfiguration
├── Project.md          # Denna fil
└── src/
    ├── main.jsx        # React app monteringspunkt
    ├── index.css       # Globala stilar
    └── App.jsx         # Huvudapplikationskomponent
```

## Framtida förbättringsmöjligheter
- LocalStorage-persistens för anteckningar och bilder
- Export/import-funktionalitet för användardata
- Sök/filtrera efter vraknamn eller år
- Klustring för bättre prestanda med många vrak
- Anpassade kartlager (satellitbilder, sjökort)
- Verklig djupdataintegration från svenska myndigheter
- Historiska bilder/dokumentationslänkar
- Integration med maritima arkeologidatabaser
- Flerspråksstöd (svenska/engelska)
- Utskrift/PDF-export av vrakrapporter
- Ruttplanering mellan vrak
- Väder/vindintegration för dykplanering
- Tidvatteninformation
- Dykcertifieringskrav per vrak
- Community-funktioner (dela vrak, recensioner)
- Mobil app-version (React Native)
- Offline-kartcachning
- GPS-positionsspårning för aktiv navigation
- Augmented reality-vrakvisualisering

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
