# Technical tutorial

Stages 1 through 5 are built. Stage 6 is dropped. Stages 7 and 8 are built. The app is a static Vite + React site. The map is MapLibre drawing a local GeoJSON file. There is no tile server and no fact API.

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

[`src/panel/CountryPanel.tsx`](../src/panel/CountryPanel.tsx) receives the selected feature’s name and looks up [`src/data/facts.ts`](../src/data/facts.ts). Every country renders a comparison, languages, peoples, and periods. A feature flagged disputed (Western Sahara) adds that label. On a wide viewport the map and the panel share one row. The panel starts at 320px. A 16px gap between them is the page color, so each frame keeps its own border. That gap is the pointer drag target and a keyboard separator: dragging left widens the panel, dragging right widens the map, and the arrow keys step by 16px. The width snaps to the 4px grid, with a floor of 240px for the panel and 280px for the map. The width is not transitioned. After each change the map calls `resize()` so the canvas matches the new column. Below 800px the gap is hidden. The panel is a sheet over the bottom of the map. It snaps among a 96px peek, half the workspace, and the workspace minus 48px. Raise and Lower step it. A drag on that control snaps to the next step. The height is not transitioned.

[`src/styles/pixel.css`](../src/styles/pixel.css) is the layout and the pixel skin. The grid is 4px. Press Start 2P is for labels. VT323 is for body text. A pressed control translates 4px down and right and loses its shadow in the same frame. The shadow is not transitioned. `@media (prefers-reduced-motion: reduce)` removes those transforms and keeps the color change.

Pixelore (`@pixelore/react`) supplies the reset button and the country card. Its `--color-po-*` tokens are overridden in `pixel.css` toward a bright 16-color palette. The published stylesheet is Tailwind v4 source, so the Vite config includes `@tailwindcss/vite`, and `pixel.css` tells Tailwind to scan Pixelore’s published `dist/index.js` for class names. App layout is still written in `pixel.css`, not Tailwind utilities. The reset button uses Pixelore’s `asChild` render so the press is the 4px CSS shift, not Pixelore’s 2px Motion ease. The stylesheet is imported once from [`src/main.tsx`](../src/main.tsx).

## Animation split

| Moment | Tool | Rule |
| --- | --- | --- |
| Press, hover color, tab | CSS | `transition` only on `transform`, or none. No blurred shadow. |
| Answer hop, card invert | Motion `steps(2)` or `steps(4)` | Under 200ms. Built in stage 7. |
| Camera | MapLibre `easeTo`, `essential: false` | About 400ms. Reduced motion jumps. |
| Country paint | `feature-state` | One paint. No color tween. |

Do not animate percentage bars, count numbers up, blend colonial colors across a year boundary, or add a scanline flicker. The provenance chip renders with the number.

## Sound

One player, no audio files. The Web Audio API makes short square-wave blips, each under about 80ms. The first click both unlocks audio and plays, because browsers block sound until a gesture. Study answers and the shell actions below use the player.

| Action | Sound |
| --- | --- |
| Press a button, including Reset view | One low tick |
| Select a country | A higher confirm blip, two quick notes |
| Camera ease | Silent. The confirm blip already marked the click |
| Hover | Silent |

Western Sahara uses the same confirm blip as any other country. The disputed line is text. A correct study answer reuses the confirm blip. A wrong answer is a lower two-note shake. A button press plays the low tick, except a quiz choice, Check, Knew it, and Missed it, which play the answer blip, and except choosing a country from the list, which plays the confirm. Mute sits in the header. The choice is stored in `localStorage` under `africa-map-muted`. `prefers-reduced-motion: reduce` keeps every blip off, including when mute is off.

Mute uses the same 4px press as the other header buttons. It still switches while reduced motion is on, and the blips stay off for as long as reduced motion is requested.

## Fact file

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

Hand-written overrides cover colonial periods, colonial names, capitals, short histories, origin badges, and countries that must not show an ethnicity bar. Wikidata SPARQL may be used while drafting. It is not a published source.

Stage 2 pins the Factbook field text for Nigeria, Tanzania, and Senegal in [`data/raw/factbook-2024.json`](../data/raw/factbook-2024.json), and the Glottolog 5.4 codes those records cite in [`data/raw/glottolog-5.4.json`](../data/raw/glottolog-5.4.json). Handwritten language, people, and period records for those three countries live in [`data/overrides/countries.json`](../data/overrides/countries.json). Colonial periods for every other map feature live in [`data/overrides/colonial.json`](../data/overrides/colonial.json). The full Factbook and Glottolog dumps are not in the repo yet. They arrive when language and people facts are filled in.

[`scripts/compile-facts.mjs`](../scripts/compile-facts.mjs) checks that every map feature has periods, every share has a year and a basis, every people share appears in the pinned Factbook text, every origin badge points at a period on that country, and every power name is in [`src/data/powers.json`](../src/data/powers.json). It then builds the study facts from those country records. Every study fact points at a country, and at a language or period when the question is about one row. A question asks for a role, a name, a power, or a period. The compiler rejects a study fact that asks for a percentage or that does not match the row it points at. `npm run facts` writes the countries and the study facts to [`src/data/facts.ts`](../src/data/facts.ts). `npm run build` runs the script first.

A learner-facing claim is specified to carry a citation. The compiler is specified to reject a claim with no citation, and to reject a URL whose host is outside `www.cia.gov`, `www.britannica.com`, `www.loc.gov`, and `glottolog.org`. That check is not running yet. Wikipedia, Wikidata, and the worldfactbook.co mirror are not published sources. The Factbook pin may still record the mirror as where the text was retrieved. The label a learner sees names the 2024 edition, because the live Factbook page is updated in place.

Which work backs which claim:

- Numbers, language lists, peoples notes, and comparison lines cite the CIA World Factbook country page.
- A Glottolog code cites `https://glottolog.org/resource/languoid/id/{code}`. That page identifies the language. It is not the source of the history sentence.
- A colonial period cites that country's Encyclopaedia Britannica history article, after the sentence has been checked against the page. A Library of Congress Country Study is the fallback when Britannica does not state the claim. A sentence neither page supports is rewritten or removed, and it does not get a link.
- Country shapes stay credited to Natural Earth on the map. Natural Earth is not a colonial source.

### Record shape

```ts
type Basis = "census" | "estimate" | "language-proxy"

type Citation = {
  id: string
  label: string
  url: string
  work: "cia-factbook" | "glottolog" | "britannica" | "loc-country-study"
}

type Provenance = {
  basis: Basis
  year: number | null
  source: string
  citationId: string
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
  historyCitationId: string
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
  citationId: string
}

type Country = {
  id: string
  name: string
  disputed: boolean
  comparison: string
  comparisonCitationId: string
  peoplesNote: string
  peoplesNoteCitationId: string
  languages: Language[]
  peoples: People[]
  periods: ColonialPeriod[]
}

type StudyAsk = "role" | "name" | "power" | "period"

type StudySource = "language" | "official" | "people" | "period"

type StudyFact = {
  id: string
  ask: StudyAsk
  source: StudySource
  countryId: string
  prompt: string
  mapPrompt: string | null
  answers: string[]
  languageId: string | null
  periodId: string | null
  year: number | null
}
```

A people row with `unpublished: true` has no share and no bar. A `language-proxy` basis is also written into the heading, not only the chip. Shares that do not total 100 render a final `OTHER / UNPUBLISHED` segment.

## Stages

**1. Shell — built.** Selectable Africa map, pixel frame, empty panel, disputed label on Western Sahara, reduced-motion camera and press behavior.

**2. Three countries — built.** Nigeria, Tanzania, and Senegal each show languages, peoples, and periods. Nigeria and Senegal people shares are Factbook estimates, each with a chip, and the gap is `OTHER / UNPUBLISHED`. Tanzania shows `NOT PUBLISHED` and no chart. Language rows have no speaker share, because the Factbook does not publish one. The compiler checks the record shape above.

**Source links.** A language row with a Glottolog code links that code, and Sources lists each code once. The Factbook chip stays text. A comparison, a peoples note, a language history, and a colonial period have no link. The reason is in stage 8 below.

**3. Colonial map — built.** Every map feature has periods. The year slider runs from 1880 to 1994 and starts at 1914. A year includes a period when the year is between its start and end, inclusive. The panel boxes every period that covers the year. If those periods name one power, the country uses that power’s color. If they name more than one power, the country uses the red “more than one administration” color. A period with no power stays the paper color. `setFeatureState` runs only for countries whose color index changed, so a year inside a period does not repaint the fill. Fill colors are not transitioned. Ethiopia is paper except for the Italian occupation of 1936–1941. Liberia is paper on the slider. Its American Colonization Society colony, 1822–1846, stays in the panel. The Natural Earth extract has no Mauritius or Seychelles polygon, so those islands are not on this map.

**4. Languages — built.** Every country lists languages. A national official language stays `official`. A language that is official only in part of the country is `co-official`. Ethiopia’s regional working languages are that case. Other named languages are `major`. Each origin badge points at a period. The panel comparison says how the official language sits next to the major spoken language. The Languages control paints a country only when it has one official language, using the color in [`src/data/official-languages.json`](../src/data/official-languages.json). More than one official language stays the paper color. Nigeria, Tanzania, and Senegal keep the 2024 Factbook pin. The other language strings are the 2025 Factbook languages field in [`data/overrides/languages.json`](../data/overrides/languages.json). Speaker shares are not charted.

**5. Peoples — built.** Every country has a peoples section. Nigeria, Tanzania, and Senegal keep the 2024 pin in [`data/raw/factbook-2024.json`](../data/raw/factbook-2024.json). The other countries use the 2025 ethnic-groups field in [`data/overrides/peoples.json`](../data/overrides/peoples.json). A row is charted only when that string names the group with a percentage and one year marker. `(YYYY est.)` is an estimate and `(YYYY census)` is a census. A marker such as `(2014-15 est.)` is one estimate, and the chip year is the last year in the range. A percentage with no year, two different year markers, or a line that does not give one share per named people is `NOT PUBLISHED` and has no bars. `other` is not a row. The panel’s remainder bar covers the gap. A continental or racial total, such as South Africa’s population groups or Mozambique’s “African 99%,” is not charted. No 2025 string says the figures are by language, so this pin has no `language-proxy` row. A people links a language only when the names match, including the Igbo/Ibo and Swahili/Kiswahili aliases. Western Sahara and Somaliland have no separate entry. The map does not color a country by people.

**6. Patterns — dropped.** Named patterns are not built. A pattern title would state a conclusion and light the countries that fit it. The map does not open with that reading. There is no peoples choropleth. “No count published” stays a panel state.

**7. Study — built.** The Study button opens flashcards, a quiz, point-on-map, and fill-in-the-blank. All four read `studyFacts`. A session is eight questions. Cards, quiz, and fill-in draw two of each ask. Point draws clues that name one country and do not use that country's name. The count is how many answers in the session were correct. There is no rarity score.

A correct answer hops 8px with `steps(4)`, plays the confirm blip, and shows the provenance chip when the language or person it points at has one. A wrong answer shakes and plays the lower blip, then shows the record's answer. Showing a flashcard answer squashes the card with `scaleY` and `steps(2)`, under 200ms, then opens it again. Reduced motion keeps the green or red color and drops the hop, the shake, the squash, and the blips. Power and period rows have no share chip.

**8. Fit — built.** Find a country filters the map features and lists every one when the field is focused. Enter or a click selects that country, marks it, and moves the camera when the country is small or off screen. Below 800px the panel is the stepped sheet described above. Study keys, when focus is not in a field or on a button: 1–4 answers a quiz, Enter shows a card or goes to the next question, K marks knew it, and M marks missed it. Point mode also accepts the country chosen from the list.

Sources lists each Glottolog 5.4 code once. A language row with a code links `https://glottolog.org/resource/languoid/id/{code}` as `Glottolog 5.4`. That link names the language. It is not the source of the history sentence. The Factbook chip stays text. On 14 Dec 2026 the country pages at `www.cia.gov/the-world-factbook/countries/` returned the Factbook sunset notice, so those URLs are not attached to the chip. A colonial period still has no link, because its sentence has not been checked against that country's Britannica history article. The header mute control and the shell blips are in place.

## Commands

```bash
npm install
npm run facts
npm run dev
npm run build
```
