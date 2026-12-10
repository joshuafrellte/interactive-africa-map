# Decisions

This file records the original request, the decisions that are locked, and the places the work departed from the first writeup. Later stages append a log entry when they depart from this spec. They do not rewrite the earlier entries.

## Original request

An interactive map of Africa for learning languages, ethnicities, colonial histories, and how they intersect.

The first feature list was:

1. **Language map.** Official, co-official, and other major languages. A badge for where the language came from (native, colonial, creole, and similar). An approximate percentage. A short history tied to the colonial map. A comparison of official language and major language.
2. **Ethnic map.** Major ethnicities per country, approximate percentages, connected to the language map.
3. **Colonial map.** Colonizer, colonial name, capital and other cities, and a short history tied to the language map.
4. **Overlap map.** One overlay of language, ethnicity, and colonization to show trends.
5. **Learning mode.** Flashcards, quiz, point on the map, fill in the blanks, and a Krillion-style score where a rarer answer is worth more points.

## Locked decisions

**One record, many views.** A country holds languages, peoples, and colonial periods. Map modes and study modes read that record. They do not keep a second copy of the facts.

**Provenance is on the chart.** Every share shows an approximate value, a basis (`CENSUS`, `ESTIMATE`, or `LANGUAGE PROXY`), a year, and a source. The chip renders with the number. Bars that do not total 100 end in `OTHER / UNPUBLISHED`. A country that has not published an ethnic count shows `NOT PUBLISHED` and no bar. The map never fills a country with one ethnicity color.

**Colonial rule is a period.** The year control is the label. Each period has a power, a colonial name, years, a capital, and other cities. Ethiopia and Liberia get their own histories. Western Sahara stays labeled disputed.

**Language origin is five badges.** Indigenous, regional lingua franca, colonial official, creole, and diaspora. The badge caption names the colonial period it refers to. The panel compares official language with major spoken language.

**Overlap is a set of named patterns.** About ten claims, each lighting its countries together and naming the comparison. A raw triple overlay is not the interface.

**Study modes share a fact bank.** Flashcards, quiz, point on the map, and fill in the blank. Questions ask for a role, a name, a power, or a period. They do not ask for a precise percentage. A session may show a plain count of correct answers.

**Krillion is the look.** Bright 8-bit color, tactile controls, Press Start 2P for labels, VT323 for text and chips. There is no rarity score and no mode that needs one.

**Motion stays on the pixel grid.** Press and palette swaps are CSS. Sequenced feedback uses Motion with `steps()`. The camera uses MapLibre `easeTo` with `essential: false`. Reduced motion keeps the color change and drops the movement. Bars do not grow. Numbers do not count up. Colonial colors do not blend. There is no scanline flicker.

**Facts are compiled, not fetched.** Pin Natural Earth, Glottolog, a Factbook snapshot, and a peoples table. Hand-written overrides hold periods, histories, badges, and unpublished counts. A build script emits the file the app imports. Wikidata is a checklist while drafting, not a published source.

**Build order.** Shell, then Nigeria / Tanzania / Senegal, then colonial periods for the continent, then languages, then peoples, then patterns, then study modes, then fit (search, mobile sheet, keyboard, sources, mute, browser pass).

## Deviations from the original request

- “Krillion-style” scoring, where a rarer answer is worth more points, became the visual style. Rarity scoring was removed after it was clarified as the aesthetic: colorful, 8-bit, tactile, and playful.
- A single colonizer field became dated periods, because a handover changes the language story.
- Native / colonial / creole became five origin badges so Arabic, Afrikaans, Swahili, and creoles are not forced into one of three labels.
- A free-form overlay of three maps became named patterns. A raw triple overlay was judged too noisy to teach from.
- Live APIs were rejected for learner-facing facts. Reference tables are pinned dumps. Interpretation is handwritten so the chip and the quiz cannot drift overnight.
- Percentage bars and quiz items must not present an estimate as a current census. Quiz items do not ask for a precise percentage.
- Ethnicity is not drawn as a country choropleth.

## Log

### Stage 1 — shell

Built a selectable Natural Earth Africa map, a pixel frame, and an empty country panel. Western Sahara is marked disputed. Facts, modes, and study tools are not in the app.

Natural Earth 50m draws Somaliland as its own polygon and marks its type as a sovereign country. Stage 1 keeps that polygon and does not add a disputed label. The locked disputed label is Western Sahara, which Natural Earth marks Indeterminate.

Pixelore 0.2.1 supplies the reset button and the country card. Its published `styles.css` is Tailwind v4 source (`@import "tailwindcss"`), not a compiled file. `@tailwindcss/vite` was added so those components’ classes compile. The published package does not include the component sources that stylesheet tries to scan, so `src/styles/pixel.css` points Tailwind at `@pixelore/react/dist/index.js`. Layout and the 4px press stay in `pixel.css`. Token overrides set `--color-po-*` to a bright palette. The reset button uses `asChild` so the press is a hard 4px CSS shift. Pixelore’s own button motion is a 2px ease, which does not match the locked animation rule.

MapLibre 6 has no `respectPrefersReducedMotion` map option. `easeTo` already jumps when reduced motion is requested, unless `essential` is true. Calls pass `essential: false`.

The stepped mobile sheet, country search, study-mode Motion sequences, mode tabs, and the fact compiler are not in this pass. They remain in the stages above.
