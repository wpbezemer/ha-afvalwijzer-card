# Afvalwijzer Card

**Nederlands** | [English](README.en.md)

Een mooie Lovelace custom card voor Home Assistant die ophaaldata van afvalfracties toont met urgentie-indicatoren.

Werkt samen met de [Afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer) integratie van [@xirixiz](https://github.com/xirixiz). Getest en ontwikkeld op basis van deze integratie.

> ✅ Getest met [homeassistant-afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer)

![Afvalwijzer Card preview](https://raw.githubusercontent.com/wpbezemer/ha-afvalwijzer-card/main/afvalwijzer-card-preview.png)

## Functies

- Toont ophaaldata voor Restafval, GFT, Papier, Plastic/PMD en Container reiniging
- Automatische urgentie-kleuren (Vandaag / Morgen / Deze week / Volgende week)
- Sorteert automatisch op dichtstbijzijnde ophaaldag
- Groepeert per sectie op basis van kalenderweek
- Korte namen, zonder de naam van het apparaat, of een eigen naam per entiteit
- Gesplitst icoon voor duo-containers, en een eigen afvalsoort en kleur per entiteit
- Eerste dag van de week volgens je Home Assistant-profiel
- Nederlands en Engels, volgens de taal van je Home Assistant-profiel
- Visuele editor met de invoervelden van Home Assistant zelf
- Werkt met de `days_until_collection_date` attribuut

## Vereisten

Deze card is getest met de [homeassistant-afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer) integratie van [@xirixiz](https://github.com/xirixiz). De sensoren van deze integratie leveren o.a. het `days_until_collection_date` attribuut waar de card gebruik van maakt.

Installeer eerst de Afvalwijzer integratie via HACS voordat je deze card gebruikt.

## Installatie via HACS

1. Ga naar HACS → Frontend
2. Klik op de drie puntjes rechtsboven → **Custom repositories**
3. Voeg toe: `https://github.com/wpbezemer/ha-afvalwijzer-card` als type **Dashboard**
4. Zoek naar **Afvalwijzer Card** en installeer
5. Herstart Home Assistant of ververs de browser

## Handmatige installatie

1. Download `afvalwijzer-card.js`
2. Zet het bestand in `/config/www/afvalwijzer-card.js`
3. Ga naar **Instellingen → Dashboards → Resources**
4. Voeg toe: `/local/afvalwijzer-card.js` als type **JavaScript module**
5. Herstart of ververs de browser

## Configuratie

### Via de visuele editor

Voeg een nieuwe kaart toe en zoek op **Afvalwijzer Card**. In de editor stel je de titel in en kun je sensoren kiezen, vervangen en verwijderen. Met het potlood open je de instellingen van een entiteit: de naam, de afvalsoort en de kleur.

### Via YAML

```yaml
type: custom:afvalwijzer-card
title: Afvalkalender
entities:
  - sensor.afvalwijzer_restafval
  - sensor.afvalwijzer_gft
  - entity: sensor.afvalwijzer_papier
    name: Blauwe bak
  - sensor.afvalwijzer_pmd
```

### Opties

| Optie | Type | Standaard | Omschrijving |
|-------|------|-----------|--------------|
| `title` | string | `Afvalkalender` (Engels: `Waste calendar`) | Titel van de kaart |
| `entities` | list | verplicht | Lijst van sensor entiteiten: een entiteit-ID, of een object met de opties hieronder |

Opties per entiteit:

| Optie | Type | Standaard | Omschrijving |
|-------|------|-----------|--------------|
| `entity` | string | verplicht | Entiteit-ID van de sensor |
| `name` | string of naamdelen | Naam van de entiteit | Naam op de kaart |
| `colors` | list | Kleur van de fractie | Eén kleur, of twee voor een gesplitst icoon |
| `waste_types` | list | Fractie uit de naam | Eén fractie, of twee voor een gesplitst icoon: `rest`, `gft`, `papier`, `pmd` of `reiniging` |

### Namen

De kaart toont de naam van de entiteit zonder de naam van het apparaat, bijvoorbeeld `Papier` in plaats van `Afvalwijzer 1234AB 1 Papier`. In de editor kun je per entiteit een eigen naam invullen, of een naam samenstellen uit delen zoals apparaat en entiteit. Het naamveld in de editor heeft Home Assistant 2025.11 of nieuwer nodig.

### Duo-containers en kleuren

Een duo-container is één container met twee soorten afval. De kaart toont daarvoor een gesplitst icoon, met de kleur en het icoon van allebei. Dat gebeurt vanzelf als de sensor een attribuut `waste_types` heeft met twee fracties, bijvoorbeeld `rest` en `gfte`.

Anders kies je de fracties zelf met `waste_types`, en als je wilt ook de kleuren:

```yaml
entities:
  - entity: sensor.afvalwijzer_restafval_gft
    waste_types: [rest, gft]
  - entity: sensor.afvalwijzer_papier_pmd
    waste_types: [papier, pmd]
    colors: [blue, "#ec5908"]
```

- Bij twee waarden is de eerste voor de linkerhelft en de tweede voor de rechterhelft.
- Een kleur is een naam uit de kleurenlijst van Home Assistant, zoals `blue` of `deep-purple`, of een CSS-kleur zoals `#ec5908`. In de editor typ je een kleurcode in het zoekveld van de kleurenlijst.
- Kies je in de editor een tweede afvalsoort, en staan er twee in de naam van de entiteit, zoals `Restafval/GFT`? Dan vult de editor de eerste in als voorstel.

### Eerste dag van de week

De kaart gebruikt **Eerste dag van de week** uit je Home Assistant-profiel. Staat die op **Automatisch**, dan bepaalt de taal van je profiel de dag: maandag bij `Nederlands` en `English (GB)`, zondag bij `English`.

De optie `week_starts_on` uit eerdere versies wordt niet meer gebruikt.

## Urgentie-niveaus

| Label | Wanneer | Kleur |
|-------|---------|-------|
| **Vandaag!** | Ophaaldag is vandaag | Rood |
| **Morgen!** | Ophaaldag is morgen | Oranje |
| **X dagen** | Over 2 tot en met 6 dagen | Amber |
| **X dagen** | Over 7 dagen of later | Grijs |

## Ondersteunde fracties

De kaart herkent automatisch de fractie op basis van de naam van de entiteit en toont het bijbehorende icoon en kleur. De naam van het apparaat en een eigen naam op de kaart tellen niet mee.

| Fractie | Herkend op | Kleur |
|---------|-----------|-------|
| Plastic / PMD | `plastic`, `pmd` | Oranje |
| GFT / Bio | `gft`, `bio`, `groen` | Groen |
| Papier | `papier`, `blauw`, `karton` | Blauw |
| Restafval | `rest`, `grijs` | Grijs |
| Container reiniging | `schoon`, `cleaning`, `reinig` | Paars |

## Ontwikkeling

De broncode staat in `src/`. `afvalwijzer-card.js` wordt daaruit gebouwd: pas dat bestand niet rechtstreeks aan.

```bash
npm install
npm run build   # bouwt afvalwijzer-card.js
npm test        # draait de tests
```

Commit na een wijziging in `src/` ook het opnieuw gebouwde `afvalwijzer-card.js`.

### Een taal toevoegen

1. Kopieer `src/translations/en.json` naar een bestand met de taalcode, bijvoorbeeld `de.json`.
2. Vertaal de teksten. Laat de sleutels en de delen tussen accolades, zoals `{days}`, ongewijzigd.
3. Importeer het bestand in `src/localize.js` en voeg de taal toe aan `TRANSLATIONS`.
4. Draai `npm run build` en `npm test`.

## Licentie

MIT License
