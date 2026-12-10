# Technical tutorial

Stage 1 is built. Stages 2–8 are planned. The app is a static Vite + React site. The map is MapLibre drawing a local GeoJSON file. There is no tile server and no fact API.

## Stage 1 map flow

```
public/geo/africa.json
        │
        ▼
   AfricaMap  ──── click feature ────►  CountryPanel
        │
        └── easeTo (essential: false) ──► camera
```

[`public/geo/africa.json`](../public/geo/africa.json) is Natural Earth 50m admin-0, filtered to Africa, committed in the repo. Its `license` member records the public-domain source. Each feature also stores `minX`, `minY`, `maxX`, and `maxY` so the camera uses the country's real bounds. The Map `workerUrl` prop points MapLibre at its packaged worker, because Vite does not serve that file next to the bundled library.

[`src/map/AfricaMap.tsx`](../src/map/AfricaMap.tsx) loads that file as one GeoJSON source with a background, a fill, and a line layer. Hover and selection use `feature-state`:

- `hover` thickens the stroke.
- `selected` swaps the fill.
- `flash` is set on click and cleared after about 100ms, which is the two-frame accent.

If the clicked country’s bounds are off-screen or very small, the map calls `easeTo` for about 400ms with `essential: false`. MapLibre 6 skips that flight when the user prefers reduced motion, unless `essential` is true.

[`src/panel/CountryPanel.tsx`](../src/panel/CountryPanel.tsx) receives the selected feature’s name. The body says facts arrive in the next stage. A feature flagged disputed (Western Sahara) adds that label. On a wide viewport the panel is a fixed side column. On a narrow viewport it stacks under the map. The stepped mobile sheet is stage 8 and is not implemented.

[`src/styles/pixel.css`](../src/styles/pixel.css) is the layout and the pixel skin. The grid is 4px. Press Start 2P is for labels. VT323 is for body text. A pressed control translates 4px down and right and loses its shadow in the same frame. The shadow is not transitioned. `@media (prefers-reduced-motion: reduce)` removes those transforms and keeps the color change.

Pixelore (`@pixelore/react`) supplies the reset button and the country card. Its `--color-po-*` tokens are overridden in `pixel.css` toward a bright 16-color palette. The published stylesheet is Tailwind v4 source, so the Vite config includes `@tailwindcss/vite`, and `pixel.css` tells Tailwind to scan Pixelore’s published `dist/index.js` for class names. App layout is still written in `pixel.css`, not Tailwind utilities. The reset button uses Pixelore’s `asChild` render so the press is the 4px CSS shift, not Pixelore’s 2px Motion ease. The stylesheet is imported once from [`src/main.tsx`](../src/main.tsx).

## Animation split

| Moment | Tool | Rule |
| --- | --- | --- |
| Press, hover color, tab | CSS | `transition` only on `transform`, or none. No blurred shadow. |
| Answer hop, card invert, pattern sequence | Motion `steps(2)` or `steps(4)` | Under 200ms. Not built until stage 7. |
| Camera | MapLibre `easeTo`, `essential: false` | About 400ms. Reduced motion jumps. |
| Country paint | `feature-state` | One paint. No color tween. |

Do not animate percentage bars, count numbers up, blend colonial colors across a year boundary, or add a scanline flicker. The provenance chip renders with the number.

## Fact file, from stage 2

The running app imports one compiled module. It does not call Glottolog, the Factbook, Wikidata, or a countries API.

```
data/raw/          pinned dumps, each with a version and retrieval date
data/overrides/    periods, histories, badges, unpublished counts
        │
        ▼
  build script
        │
        ▼
  src/data/facts.ts     the only file the UI imports
```

Pinned inputs:

- Natural Earth for shapes (already in `public/geo/africa.json`).
- Glottolog CSV/CLDF for language name, family, and glottocode.
- A public-domain Factbook snapshot for official and major languages and speaker shares.
- A peoples table that already stores basis (census, estimate, or language proxy).

Hand-written overrides cover colonial periods, colonial names, capitals, short histories, origin badges, pattern claims, and countries that must not show an ethnicity bar. Wikidata SPARQL may be used while drafting. It is not a published source.

The script checks that every share has a year and a basis, every origin badge points at a period, and every study fact points at a record.

### Record shape

```ts
type Basis = "census" | "estimate" | "language-proxy"

type Provenance = {
  basis: Basis
  year: number | null
  source: string
}

type LanguageRole = "official" | "co-official" | "major"

type Origin =
  | "indigenous"
  | "lingua-franca"
  | "colonial-official"
  | "creole"
  | "diaspora"

type Language = {
  id: string
  name: string
  role: LanguageRole
  share: number | null
  provenance: Provenance | null
  origin: Origin
  periodId: string | null
  history: string
  glottocode: string | null
}

type People = {
  id: string
  name: string
  share: number | null
  provenance: Provenance | null
  languageIds: string[]
  unpublished: boolean
}

type ColonialPeriod = {
  id: string
  power: string | null
  colonialName: string | null
  startYear: number | null
  endYear: number | null
  capital: string | null
  cities: string[]
  history: string
}

type Country = {
  id: string
  name: string
  disputed: boolean
  languages: Language[]
  peoples: People[]
  periods: ColonialPeriod[]
}

type Pattern = {
  id: string
  title: string
  comparison: string
  countryIds: string[]
  exampleIds: string[]
}
```

A people row with `unpublished: true` has no share and no bar. A `language-proxy` basis is also written into the heading, not only the chip. Shares that do not total 100 render a final `OTHER / UNPUBLISHED` segment.

## Stages

**1. Shell — built.** Selectable Africa map, pixel frame, empty panel, disputed label on Western Sahara, reduced-motion camera and press behavior.

**2. Three countries — planned.** Done when Nigeria, Tanzania, and Senegal each show languages, peoples, and periods, and every share has a chip. A missing ethnic count shows `NOT PUBLISHED` and no chart. The record shape above is what the compiler checks.

**3. Colonial map — planned.** Done when every country has periods, the year control repaints only at a period boundary, and Ethiopia and Liberia have their own histories.

**4. Languages — planned.** Done when every country lists official, co-official, and major languages, each origin badge names a period, and the panel compares official language with major spoken language.

**5. Peoples — planned.** Done when the largest reported groups carry share, year, and basis, language-proxy rows say so, and no country is filled with one ethnicity color.

**6. Patterns — planned.** Done when about ten named patterns light their countries in one paint, and each title states the comparison. A pattern that cannot point at country records is not included.

**7. Study — planned.** Done when flashcards, quiz, point-on-map, and fill-in-the-blank read one fact bank. Questions ask for a role, name, power, or period. A correct answer hops and shows the chip. A wrong answer shakes. A session may show a plain correct count. There is no rarity score.

**8. Fit — planned.** Done when small states are reachable from a list or search, the mobile sheet steps up, study controls work from the keyboard, a sources view collects the chips, the click can be muted, and the browser pass covers select, year change, pattern highlight, and each study mode.

## Commands

```bash
npm install
npm run dev
npm run build
```
