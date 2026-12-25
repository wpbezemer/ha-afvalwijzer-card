# Afvalwijzer Card

[Nederlands](README.md) | **English**

A clean Lovelace custom card for Home Assistant that shows waste collection dates with urgency indicators.

Works with the [Afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer) integration by [@xirixiz](https://github.com/xirixiz). Tested and developed with this integration.

> ✅ Tested with [homeassistant-afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer)

![Afvalwijzer Card preview](https://raw.githubusercontent.com/wpbezemer/ha-afvalwijzer-card/main/afvalwijzer-card-preview.png)

## Features

- Shows collection dates for residual waste, organic waste (GFT), paper, plastic/PMD and container cleaning
- Automatic urgency colors (Today / Tomorrow / This week / Next week)
- Sorts by the nearest collection date automatically
- Groups into sections by calendar week
- Short names, without the name of the device, or your own name per entity
- Split icon for duo containers, and your own waste type and color per entity
- First day of the week from your Home Assistant profile
- Dutch and English, following the language of your Home Assistant profile
- Visual editor with Home Assistant's own input fields
- Works with the `days_until_collection_date` attribute

## Requirements

This card is tested with the [homeassistant-afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer) integration by [@xirixiz](https://github.com/xirixiz). Among other things, its sensors provide the `days_until_collection_date` attribute that the card uses.

Install the Afvalwijzer integration through HACS before you use this card.

## Installation through HACS

1. Go to HACS → Frontend
2. Click the three dots in the top right → **Custom repositories**
3. Add `https://github.com/wpbezemer/ha-afvalwijzer-card` with type **Dashboard**
4. Search for **Afvalwijzer Card** and install it
5. Restart Home Assistant or refresh the browser

## Manual installation

1. Download `afvalwijzer-card.js`
2. Put the file in `/config/www/afvalwijzer-card.js`
3. Go to **Settings → Dashboards → Resources**
4. Add `/local/afvalwijzer-card.js` with type **JavaScript module**
5. Restart or refresh the browser

## Configuration

### With the visual editor

Add a new card and search for **Afvalwijzer Card**. In the editor you set the title, and you can choose, replace and remove sensors. The pencil opens the settings of an entity: its name, waste type and color.

### With YAML

```yaml
type: custom:afvalwijzer-card
title: Waste calendar
entities:
  - sensor.afvalwijzer_restafval
  - sensor.afvalwijzer_gft
  - entity: sensor.afvalwijzer_papier
    name: Blue bin
  - sensor.afvalwijzer_pmd
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | string | `Waste calendar` (Dutch: `Afvalkalender`) | Title of the card |
| `entities` | list | required | List of sensor entities: an entity ID, or an object with the options below |

Options per entity:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `entity` | string | required | Entity ID of the sensor |
| `name` | string or name parts | Name of the entity | Name on the card |
| `colors` | list | Color of the waste type | One color, or two for a split icon |
| `waste_types` | list | Waste type in the name | One waste type, or two for a split icon: `rest`, `gft`, `papier`, `pmd` or `reiniging` |

### Names

The card shows the name of the entity without the name of the device, for example `Papier` instead of `Afvalwijzer 1234AB 1 Papier`. In the editor you can enter your own name per entity, or build a name from parts such as device and entity. The name field in the editor needs Home Assistant 2025.11 or newer.

### Duo containers and colors

A duo container is one container for two types of waste. The card shows a split icon for it, with the color and icon of both. That happens by itself if the sensor has an attribute `waste_types` with two waste types, for example `rest` and `gfte`.

Otherwise you choose the waste types yourself with `waste_types`, and the colors too if you want:

```yaml
entities:
  - entity: sensor.afvalwijzer_restafval_gft
    waste_types: [rest, gft]
  - entity: sensor.afvalwijzer_papier_pmd
    waste_types: [papier, pmd]
    colors: [blue, "#ec5908"]
```

- With two values, the first is for the left half and the second for the right half.
- A color is a name from Home Assistant's color list, such as `blue` or `deep-purple`, or a CSS color such as `#ec5908`. In the editor, type a color code in the search field of the color list.
- If you choose a second waste type in the editor and the name of the entity has two in it, such as `Restafval/GFT`, the editor fills in the first one as a proposal.

### First day of the week

The card uses **First day of the week** from your Home Assistant profile. If that is set to **Auto**, the language of your profile decides: Monday for `Nederlands` and `English (GB)`, Sunday for `English`.

The `week_starts_on` option from earlier versions is no longer used.

## Urgency levels

| Label | When | Color |
|-------|------|-------|
| **Today!** | Collection is today | Red |
| **Tomorrow!** | Collection is tomorrow | Orange |
| **X days** | In 2 to 6 days | Amber |
| **X days** | In 7 days or later | Grey |

## Supported waste types

The card recognizes the waste type from the name of the entity and shows the matching icon and color. The name of the device and your own name on the card don't count.

| Waste type | Recognized by | Color |
|------------|---------------|-------|
| Plastic / PMD | `plastic`, `pmd` | Orange |
| Organic waste (GFT / Bio) | `gft`, `bio`, `groen` | Green |
| Paper | `papier`, `blauw`, `karton` | Blue |
| Residual waste | `rest`, `grijs` | Grey |
| Container cleaning | `schoon`, `cleaning`, `reinig` | Purple |

## Development

The source code is in `src/`. `afvalwijzer-card.js` is built from it: don't edit that file directly.

```bash
npm install
npm run build   # builds afvalwijzer-card.js
npm test        # runs the tests
```

After a change in `src/`, also commit the rebuilt `afvalwijzer-card.js`.

### Adding a language

1. Copy `src/translations/en.json` to a file named after the language code, for example `de.json`.
2. Translate the texts. Leave the keys and the parts between braces, such as `{days}`, unchanged.
3. Import the file in `src/localize.js` and add the language to `TRANSLATIONS`.
4. Run `npm run build` and `npm test`.

## License

MIT License
