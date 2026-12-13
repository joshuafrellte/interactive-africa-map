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

**Every claim names a page.** The source name on a share's chip is a link. The basis and the year stay text. A comparison, a peoples note, a language history, or a colonial period has one link under that block. Sentences that rest on the same page share the link. A Glottolog code has its own link, and that link identifies the language rather than supporting the history sentence. The year control does not cite a separate work. A citation is pinned in the compiled record. A claim with no citation does not ship. The allowed hosts are `www.cia.gov`, `www.britannica.com`, `www.loc.gov`, and `glottolog.org`. Wikipedia, Wikidata, and the worldfactbook.co mirror are not published sources. Numbers, language lists, peoples notes, and comparison lines cite the CIA World Factbook, 2024 edition. A colonial period cites that country's Encyclopaedia Britannica history article after the sentence has been checked against the page. A Library of Congress Country Study is the fallback when Britannica does not state the claim. A sentence neither page supports is rewritten or removed, and it does not get a link. Natural Earth remains the credit for shapes. It is not a colonial source.

**Colonial rule is a period.** The year control is the label. Each period has a power, a colonial name, years, a capital, and other cities. Ethiopia and Liberia get their own histories. Western Sahara stays labeled disputed.

**Language origin is five badges.** Indigenous, regional lingua franca, colonial official, creole, and diaspora. The badge caption names the colonial period it refers to. The panel compares official language with major spoken language.

**Every national official language stays official.** If a country has two official languages, both are recorded as official. Neither is demoted to co-official so the map can pick a color. Tanzania lists Swahili and English both as official. `co-official` is only for a language that is official in part of the country. The official-language fill paints a country when it has one official language. A country with more than one stays the paper color, and the panel lists each official language.

**Peoples are country-level statements.** The peoples map does not name a group in the fill. A country with no published count stays the paper color. The fill classes are settled in stage 6. Three examples are already locked: the largest reported group is under half the country, no count is published, and the official language is not the largest reported group's language.

**Overlap is a set of named patterns.** About ten claims, each lighting its countries together and naming the comparison. A raw triple overlay is not the interface.

**Study modes share a fact bank.** Flashcards, quiz, point on the map, and fill in the blank. Questions ask for a role, a name, a power, or a period. They do not ask for a precise percentage. A session may show a plain count of correct answers.

**Krillion is the look.** Bright 8-bit color, tactile controls, Press Start 2P for labels, VT323 for text and chips. There is no rarity score and no mode that needs one.

**Motion stays on the pixel grid.** Press and palette swaps are CSS. Sequenced feedback uses Motion with `steps()`. The camera uses MapLibre `easeTo` with `essential: false`. Reduced motion keeps the color change and drops the movement. Bars do not grow. Numbers do not count up. Colonial colors do not blend. There is no scanline flicker.

**Sound is square-wave blips.** The Web Audio API generates them. There are no audio files. A button press is one low tick. Selecting a country is a higher two-note confirm. Hover and the camera ease are silent. Western Sahara does not get its own sting. Study answers reuse those blips. A header mute control stores the choice in `localStorage`. Reduced motion leaves the blips off.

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

### Sound plan

Specified after the shell, not built. Shell actions get two blips: a tick for a button press, and a two-note confirm for selecting a country. The mute control is part of stage 8. Correct and wrong study sounds are part of stage 7 and call the same player. Hover, camera movement, and the disputed label stay silent.

### Stage 2 — three countries

Nigeria, Tanzania, and Senegal are compiled from handwritten overrides checked against a pinned Factbook 2024 excerpt and the Glottolog 5.4 codes those records cite. The full dumps are not in the repo. They arrive when the continent is filled.

The country record gained `comparison` and `peoplesNote`. The panel needs one sentence for official language against major spoken language, and one sentence for why a people count is missing or is only an estimate.

Tanzania’s peoples section is `NOT PUBLISHED` and has no bar. The Factbook’s “African 99% / Bantu 95%” line is not charted. Nigeria and Senegal chart Factbook estimates, and each share’s chip says `ESTIMATE`. No language row has a speaker share, because the pinned Factbook text does not publish one.

Nigeria’s northern and southern protectorates overlap from 1900 to 1914. Zanzibar’s protectorate overlaps both mainland periods. Stage 3’s year control still needs a rule for a year that falls in two periods. No study facts are compiled yet.

### Map fills

Locked in the docs only. Not built.

A second national official language stays `official`. The official-language choropleth paints a country only when one language has that role. Tanzania stays the paper color on that map, and the panel lists Swahili and English.

The peoples map paints country-level statements, not group names. Unpublished countries stay the paper color. The three example classes above are named now. The exact set of fills is chosen in stage 6, with the named patterns.

### Stage 3 — colonial map

Every map feature now has handwritten periods. The year control runs from 1880 to 1994.

A year that falls in two periods shows both in the panel. If they name the same power, the fill stays that power. Nigeria’s protectorates are both Britain, so 1900–1914 stays Britain and the panel lists both names. If they name different powers, the fill is one red “more than one administration” color. Morocco from 1912 to 1955 and Cameroon from 1916 to 1959 use that color. Tanzania is red from 1890 to 1918 because British Zanzibar overlaps German East Africa. From 1920 both active periods are British, so the fill is Britain. Colors do not blend. The fill updates only when a country’s administration changes.

Ethiopia stays unpainted except for the Italian occupation of 1936–1941. Liberia’s republic stays unpainted. The American Colonization Society colony of 1822–1846 is in the panel and is outside the slider. Western Sahara stays labeled disputed, and after 1975 no power is painted.

A divided territory gets two colors only when both powers administered large parts through the same years. Togo’s smaller British strip is described in the French period and is not a second color. The Anglo-Egyptian Sudan is one named administration, not Britain plus Egypt.

The Natural Earth extract used for the map has no Mauritius or Seychelles polygon. Those islands are not given periods here.

Language and people facts are still only compiled for Nigeria, Tanzania, and Senegal. Other panels say so.

### Source links

Locked in the docs only. Not built.

The source name on a chip is specified to be the link for a share. A comparison, a peoples note, a language history, and each colonial period are specified to carry one link under that block. The host allowlist and the rule for which work backs which claim are in the locked decisions above. The panel still shows the chip as plain text. The sources view that lists each work once remains part of stage 8.

### Panel width

The wide layout no longer keeps the facts panel at a fixed 320px. That width is the start. The gap between the map and the panel is the page color, and each frame keeps its own border. Dragging that gap left or right resizes both, and the arrow keys step it by 16px. The width snaps to the 4px grid. The panel stays at least 240px and the map stays at least 280px. Below 800px the gap is hidden and the panel still stacks under the map.

### Stage 4 — languages

Every map feature now lists languages. The role follows the Factbook languages field: `(official)` stays `official`, and an official regional working language is `co-official`. Ethiopia is the co-official case. Tanzania’s Swahili and English rows were `co-official` and are now both `official`, so the language map leaves Tanzania the paper color.

The language strings for countries other than Nigeria, Tanzania, and Senegal are the 2025 Factbook languages field, retrieved on 11 Dec 2026 from thefactbook.org. Those three countries keep the 2024 pin. Ghana’s 2010 home-language list does not name English. English is still recorded as the official language, and the row says the Factbook does not name it. Western Sahara and Somaliland have no separate Factbook language entry, so they have no official language on this map and stay the paper color.

A country is painted only when it has one official language. The colors are English, French, Portuguese, Arabic, Amharic, and Bambara. Home-language percentages are not charted. People counts outside Nigeria, Tanzania, and Senegal are still not compiled.

### Stage 5 — peoples

Every map feature now has a peoples section. Nigeria, Tanzania, and Senegal stay on the 2024 pin. The other countries use the 2025 Factbook ethnic-groups field. A named group is charted when that string gives the group a percentage and one year. A range such as 2014–15 is one estimate, and the chip uses the last year. That is how Chad, the Republic of the Congo, The Gambia, and Togo are charted.

A line with no year, no per-group share, or a continental or racial total is `NOT PUBLISHED` and has no bars. The unpublished countries are Angola, Botswana, Cabo Verde, Djibouti, Algeria, Libya, Lesotho, Morocco, Mauritania, Namibia, Sudan, Tunisia, the Democratic Republic of the Congo, Burundi, Comoros, Madagascar, Rwanda, Somalia, São Tomé and Príncipe, Eswatini, South Sudan, Zimbabwe, Mozambique, South Africa, Western Sahara, and Somaliland. South Africa’s line is population groups. Mozambique’s and Zimbabwe’s named peoples sit inside an African total and have no shares of their own. No string in this pin says the count is by language, so there is no `language-proxy` row. A people links a language only when the names match. The map still has no peoples fill. Those colors stay with stage 6.

### Stage 6 — patterns

Dropped. Named patterns are not built. A title such as “colonial official language beside a different majority language” states a conclusion and lights the countries that fit it. The map does not open with that reading.

There is no peoples choropleth. Fills such as “largest group under half” or “official language is not the largest group's language” are not added. “No count published” stays a panel state: `NOT PUBLISHED`, and no bar. The map still does not color a country by people.

The intersection stays on the country card. A click still shows languages, peoples, and the colonial period for the selected year together. Comparison lines stay. They describe one country the viewer opened. Study (stage 7) and fit (stage 8) remain the next work. Fit no longer includes a pattern highlight.

### Stage 8 — fit

Search, the stepped narrow-screen sheet, keyboard study controls, the Glottolog sources list, mute, and the shell blips are in place.

The chip source name is not a link. On 14 Dec 2026, `https://www.cia.gov/the-world-factbook/countries/nigeria/` returned the Factbook sunset notice rather than the country page. That URL does not support the figure, so it is not attached. The worldfactbook.co mirror stays off the allowlist. A colonial period still has no link. The sentence has not been checked against that country's Encyclopaedia Britannica history article, and a sentence without that check does not get a link.

A language with a Glottolog code links `https://glottolog.org/resource/languoid/id/{code}`. The sources view lists each code once. That link names the language. It is not the source of the history sentence.
