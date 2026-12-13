import { readFileSync, writeFileSync } from 'node:fs'

const ROLES = new Set(['official', 'co-official', 'major'])
const ORIGINS = new Set([
  'indigenous',
  'lingua-franca',
  'colonial-official',
  'creole',
  'diaspora',
])
const BASES = new Set(['census', 'estimate', 'language-proxy'])

const factbook = JSON.parse(readFileSync('data/raw/factbook-2024.json', 'utf8'))
const glottolog = JSON.parse(readFileSync('data/raw/glottolog-5.4.json', 'utf8'))
const overrides = JSON.parse(readFileSync('data/overrides/countries.json', 'utf8'))
const colonial = JSON.parse(readFileSync('data/overrides/colonial.json', 'utf8'))
const languageOverrides = JSON.parse(readFileSync('data/overrides/languages.json', 'utf8'))
const peoplesOverrides = JSON.parse(readFileSync('data/overrides/peoples.json', 'utf8'))
const palette = JSON.parse(readFileSync('src/data/powers.json', 'utf8'))
const officialLanguageNames = new Set(
  JSON.parse(readFileSync('src/data/official-languages.json', 'utf8')).map((language) => language.name),
)
const geo = JSON.parse(readFileSync('public/geo/africa.json', 'utf8'))
const geoIds = new Set(geo.features.map((feature) => feature.properties.id))
const powerNames = new Set(palette.powers.map((power) => power.name))

const errors = []

function fail(message) {
  errors.push(message)
}

function shareText(share) {
  const rounded = Math.round(share * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

const facts = {}

for (const country of overrides.countries) {
  if (facts[country.id]) fail(`${country.id} is duplicated`)
  if (!geoIds.has(country.id)) fail(`${country.id} is not a map feature id`)
  if (!country.comparison) fail(`${country.id} needs a comparison`)
  if (!country.peoplesNote) fail(`${country.id} needs a peoples note`)

  const raw = factbook.countries[country.id]
  if (!raw) fail(`${country.id} has no Factbook pin`)

  const periodIds = checkPeriods(country.id, country.periods)
  const languages = buildLanguages(country.id, country.languages, periodIds, raw.languages)
  const languageIds = new Set(languages.map((language) => language.id))

  const peoples = buildPeoples(country.id, country.peoples, raw, languageIds)

  facts[country.id] = {
    id: country.id,
    name: country.name,
    disputed: country.disputed,
    comparison: country.comparison,
    peoplesNote: country.peoplesNote,
    languages,
    peoples,
    periods: country.periods,
  }
}

function checkShare(id, share, provenance, raw) {
  if (typeof share !== 'number' || share <= 0 || share > 100) fail(`${id} has a bad share`)
  if (!provenance) fail(`${id} share has no provenance`)
  if (!BASES.has(provenance.basis)) fail(`${id} has a bad basis`)
  if (typeof provenance.year !== 'number') fail(`${id} share has no year`)
  if (!provenance.source) fail(`${id} share has no source`)
  if (provenance.basis === 'estimate') {
    if (raw.estimateYear !== provenance.year) fail(`${id} year does not match the pin`)
    const marker = raw.estimateMarker ?? `(${provenance.year} est.)`
    if (!raw.ethnicGroups.includes(marker)) {
      fail(`${id} pin does not mark the year as an estimate`)
    }
  }
  if (provenance.basis === 'census' && raw.censusYear !== provenance.year) {
    fail(`${id} census year does not match the pin`)
  }
  if (provenance.basis === 'language-proxy' && raw.proxy !== true) {
    fail(`${id} is a language proxy but the pin does not say so`)
  }
}

function pinFromPeoples(entry) {
  return {
    ethnicGroups: entry.text,
    publishPeoples: entry.publishPeoples === true,
    estimateYear: entry.estimateYear ?? null,
    estimateMarker: entry.estimateMarker ?? null,
    censusYear: entry.censusYear ?? null,
    proxy: entry.proxy === true,
  }
}

function buildPeoples(countryId, peopleRows, raw, languageIds) {
  const peoples = []
  let shareSum = 0
  if (!Array.isArray(peopleRows) || peopleRows.length === 0) {
    fail(`${countryId} needs a peoples entry`)
    return peoples
  }
  for (const person of peopleRows) {
    if (person.unpublished) {
      if (person.share !== null || person.provenance !== null) {
        fail(`${person.id} is unpublished and still has a share`)
      }
      if (raw.publishPeoples) fail(`${person.id} is unpublished but the pin publishes peoples`)
    } else {
      if (!raw.publishPeoples) fail(`${person.id} has a published share but the pin does not`)
      checkShare(person.id, person.share, person.provenance, raw)
      if (!raw.ethnicGroups.includes(person.factbookLabel)) {
        fail(`${person.id} label is missing from the pinned ethnic text`)
      }
      if (!person.factbookLabel.includes(`${shareText(person.share)}%`)) {
        fail(`${person.id} share does not match its Factbook label`)
      }
      shareSum += person.share
    }
    for (const languageId of person.languageIds) {
      if (!languageIds.has(languageId)) fail(`${person.id} links an unknown language ${languageId}`)
    }
    peoples.push({
      id: person.id,
      name: person.name,
      share: person.share,
      provenance: person.provenance,
      languageIds: person.languageIds,
      unpublished: person.unpublished,
    })
  }
  const unpublished = peoples.every((person) => person.unpublished)
  if (unpublished && raw.publishPeoples) fail(`${countryId} pin publishes peoples`)
  if (!unpublished && peoples.some((person) => person.unpublished)) {
    fail(`${countryId} mixes unpublished and published peoples`)
  }
  shareSum = Math.round(shareSum * 10) / 10
  if (shareSum > 100) fail(`${countryId} peoples shares add to ${shareSum}`)
  return peoples
}

const geoById = new Map(geo.features.map((feature) => [feature.properties.id, feature.properties]))

for (const entry of colonial.countries) {
  if (!geoIds.has(entry.id)) {
    fail(`${entry.id} is not a map feature id`)
    continue
  }
  if (facts[entry.id]) fail(`${entry.id} already has a country record`)
  const periodIds = checkPeriods(entry.id, entry.periods)
  const extra = languageOverrides.countries.find((country) => country.id === entry.id)
  if (!extra) fail(`${entry.id} has no language record`)
  if (!extra.comparison) fail(`${entry.id} needs a comparison`)
  const languages = extra
    ? buildLanguages(entry.id, extra.languages, periodIds, extra.text)
    : []
  const peopleExtra = peoplesOverrides.countries.find((country) => country.id === entry.id)
  if (!peopleExtra) fail(`${entry.id} has no peoples record`)
  if (!peopleExtra.peoplesNote) fail(`${entry.id} needs a peoples note`)
  if (!peopleExtra.text && entry.id !== 'SAH' && entry.id !== 'SOL') {
    fail(`${entry.id} has an empty ethnic pin`)
  }
  const languageIds = new Set(languages.map((language) => language.id))
  const peoples = buildPeoples(entry.id, peopleExtra.peoples, pinFromPeoples(peopleExtra), languageIds)
  const props = geoById.get(entry.id)
  facts[entry.id] = {
    id: entry.id,
    name: props.name,
    disputed: props.disputed === true,
    comparison: extra ? extra.comparison : '',
    peoplesNote: peopleExtra.peoplesNote,
    languages,
    peoples,
    periods: entry.periods,
  }
}

for (const id of geoIds) {
  if (!facts[id] || facts[id].periods.length === 0) fail(`${id} has no colonial periods`)
}

expectPowers('NGA', 1910, ['Britain'])
expectPowers('NGA', 1914, ['Britain'])
expectPowers('ETH', 1935, [])
expectPowers('ETH', 1936, ['Italy'])
expectPowers('ETH', 1942, [])
expectPowers('LBR', 1914, [])
expectPowers('MAR', 1920, ['France', 'Spain'])
expectPowers('CMR', 1910, ['Germany'])
expectPowers('CMR', 1930, ['France', 'Britain'])
expectPowers('CMR', 1960, [])
expectPowers('SAH', 1970, ['Spain'])
expectPowers('SAH', 1980, [])
expectPowers('ZAF', 1890, ['Britain', 'Boer republics'])
expectPowers('ZAF', 1905, ['Britain'])
expectPowers('ZAF', 1930, ['South Africa'])

expectOfficial('NGA', ['English'])
expectOfficial('TZA', ['English', 'Swahili'])
expectOfficial('SEN', ['French'])
expectOfficial('ETH', ['Amharic'])
expectOfficial('ZAF', [
  'Afrikaans',
  'English',
  'Ndebele',
  'Pedi',
  'Sotho',
  'South African Sign Language',
  'Swati',
  'Tsonga',
  'Tswana',
  'Venda',
  'Xhosa',
  'Zulu',
])
expectOfficial('CMR', ['English', 'French'])
expectOfficial('SAH', [])
expectOfficial('GHA', ['English'])
expectOfficial('MLI', ['Bambara'])

for (const id of ['TZA', 'ZAF', 'SAH', 'SOL', 'MOZ', 'RWA']) expectUnpublished(id)
expectShare('NGA', 'Hausa', 30, 2018)
expectShare('GHA', 'Ewe', 12.8, 2021)
expectShare('ETH', 'Oromo', 35.8, 2022)
expectShare('GMB', 'Wolof', 12.9, 2020)
if (!facts.GHA.peoples.find((person) => person.name === 'Ewe')?.languageIds.includes('gha-ewe')) {
  fail('GHA Ewe does not link the Ewe language')
}
const kept = new Set(['NGA', 'TZA', 'SEN'])
for (const country of peoplesOverrides.countries) {
  if (kept.has(country.id)) fail(`${country.id} peoples belong on the 2024 pin`)
}
if (peoplesOverrides.countries.length !== geoIds.size - kept.size) {
  fail(`peoples pin has ${peoplesOverrides.countries.length} countries`)
}

for (const fact of Object.values(facts)) {
  if (fact.languages.length === 0) fail(`${fact.id} has no languages`)
  const official = fact.languages.filter((language) => language.role === 'official')
  if (official.length === 1 && !officialLanguageNames.has(official[0].name)) {
    fail(`${fact.id} sole official language ${official[0].name} has no map color`)
  }
  const coOfficial = fact.languages.filter((language) => language.role === 'co-official')
  if (coOfficial.length > 0 && fact.id !== 'ETH') {
    fail(`${fact.id} uses co-official outside the regional-official case`)
  }
}

function buildLanguages(countryId, items, periodIds, text) {
  const languageIds = new Set()
  const languages = []
  if (!periodIds) fail(`${countryId} has no periods to attach languages to`)
  for (const language of items ?? []) {
    if (languageIds.has(language.id)) fail(`${language.id} is duplicated`)
    languageIds.add(language.id)
    if (!ROLES.has(language.role)) fail(`${language.id} has a bad role`)
    if (!ORIGINS.has(language.origin)) fail(`${language.id} has a bad origin`)
    if (!language.periodId || !periodIds.has(language.periodId)) {
      fail(`${language.id} does not point at a period`)
    }
    if (language.glottocode !== null && language.glottocode !== undefined && !glottolog.languages[language.glottocode]) {
      fail(`${language.id} cites an unknown glottocode ${language.glottocode}`)
    }
    if (language.factbookName === null) {
      if (!language.history.includes('Factbook does not name')) {
        fail(`${language.id} is not in the Factbook list and does not say so`)
      }
    } else if (!text || !text.includes(language.factbookName)) {
      fail(`${language.id} factbook name is missing from the pinned language text`)
    }
    if (language.share === null || language.share === undefined) {
      if (language.provenance) fail(`${language.id} has a chip without a share`)
    }
    languages.push({
      id: language.id,
      name: language.name,
      role: language.role,
      share: language.share ?? null,
      provenance: language.provenance ?? null,
      origin: language.origin,
      periodId: language.periodId,
      history: language.history,
      glottocode: language.glottocode ?? null,
    })
  }
  return languages
}

function expectUnpublished(id) {
  const peoples = facts[id]?.peoples ?? []
  if (peoples.length === 0 || peoples.some((person) => !person.unpublished)) {
    fail(`${id} should have no published people count`)
  }
}

function expectShare(id, name, share, year) {
  const person = facts[id]?.peoples?.find((item) => item.name === name && item.share === share)
  if (!person || person.provenance?.year !== year || person.provenance?.basis !== 'estimate') {
    fail(`${id} ${name} should be an estimate of ${share}% in ${year}`)
  }
}

function expectOfficial(id, names) {
  const got = facts[id].languages
    .filter((language) => language.role === 'official')
    .map((language) => language.name)
    .sort()
  const want = [...names].sort()
  if (got.join('|') !== want.join('|')) {
    fail(`${id} official languages: ${got.join(', ') || 'none'} expected ${want.join(', ') || 'none'}`)
  }
}

function checkPeriods(countryId, periods) {
  const periodIds = new Set()
  if (!Array.isArray(periods) || periods.length === 0) fail(`${countryId} needs periods`)
  for (const period of periods) {
    if (periodIds.has(period.id)) fail(`${period.id} is duplicated`)
    periodIds.add(period.id)
    if (period.startYear !== null && period.endYear !== null && period.startYear > period.endYear) {
      fail(`${period.id} ends before it starts`)
    }
    if (!Array.isArray(period.cities)) fail(`${period.id} needs a cities array`)
    if (!period.history) fail(`${period.id} needs a history`)
    if (period.power !== null && !powerNames.has(period.power)) fail(`${period.id} has an unknown power`)
    if (period.power === null && !period.colonialName) fail(`${period.id} needs a name`)
  }
  return periodIds
}

function activePowers(periods, year) {
  const names = new Set()
  for (const period of periods) {
    if (period.startYear === null || year < period.startYear) continue
    if (period.endYear !== null && year > period.endYear) continue
    if (period.power) names.add(period.power)
  }
  return [...names].sort()
}

function expectPowers(id, year, expected) {
  const got = activePowers(facts[id].periods, year)
  const want = [...expected].sort()
  if (got.join('|') !== want.join('|')) {
    fail(`${id} in ${year}: ${got.join(', ') || 'none'} expected ${want.join(', ') || 'none'}`)
  }
}

const ROLE_POINT = {
  official: 'an official language',
  'co-official': 'a co-official language',
  major: 'a major language',
}

const studyFacts = buildStudyFacts()
checkStudyFacts(studyFacts)

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}

const output = `// Generated by scripts/compile-facts.mjs. Do not edit.
import type { Country, StudyFact } from './types.ts'

export type {
  Basis,
  Provenance,
  LanguageRole,
  Origin,
  Language,
  People,
  ColonialPeriod,
  Country,
  StudyAsk,
  StudySource,
  StudyFact,
} from './types.ts'

export const facts: Record<string, Country> = ${JSON.stringify(facts, null, 2)}

export const studyFacts: StudyFact[] = ${JSON.stringify(studyFacts, null, 2)}
`

writeFileSync('src/data/facts.ts', output)
console.log(`compiled ${Object.keys(facts).length} countries and ${studyFacts.length} study facts`)

function yearPhrase(period) {
  if (period.startYear === null && period.endYear === null) return 'for years the record does not publish'
  if (period.startYear === null) return `until ${period.endYear}`
  if (period.endYear === null) return `from ${period.startYear} onward`
  return `from ${period.startYear} to ${period.endYear}`
}

function solePowerYear(periods, period) {
  if (!period.power || period.startYear === null) return null
  const end = period.endYear ?? period.startYear
  const mid = Math.round((period.startYear + end) / 2)
  for (const year of [mid, period.startYear, end]) {
    const powers = activePowers(periods, year)
    if (powers.length === 1 && powers[0] === period.power) return year
  }
  return null
}

function buildStudyFacts() {
  const built = []
  const seen = new Set()
  function add(fact) {
    if (seen.has(fact.id)) fail(`${fact.id} is a duplicated study fact`)
    seen.add(fact.id)
    built.push(fact)
  }

  for (const country of Object.values(facts)) {
    for (const language of country.languages) {
      add({
        id: `role:${language.id}`,
        ask: 'role',
        source: 'language',
        countryId: country.id,
        prompt: `What is the role of ${language.name} in ${country.name}?`,
        mapPrompt: null,
        answers: [language.role],
        languageId: language.id,
        periodId: language.periodId,
        year: null,
      })
    }

    const official = country.languages.filter((language) => language.role === 'official')
    if (official.length > 0) {
      add({
        id: `name:${country.id}`,
        ask: 'name',
        source: 'official',
        countryId: country.id,
        prompt: `Name an official language of ${country.name}.`,
        mapPrompt: null,
        answers: official.map((language) => language.name),
        languageId: null,
        periodId: null,
        year: null,
      })
    }

    const published = country.peoples.filter((person) => !person.unpublished && person.name)
    if (published.length > 0) {
      add({
        id: `people:${country.id}`,
        ask: 'name',
        source: 'people',
        countryId: country.id,
        prompt: `Name a people recorded for ${country.name}.`,
        mapPrompt: null,
        answers: published.map((person) => person.name),
        languageId: null,
        periodId: null,
        year: null,
      })
    }

    const powerYears = new Set()
    for (const period of country.periods) {
      if (period.power && period.colonialName) {
        add({
          id: `period:${period.id}`,
          ask: 'period',
          source: 'period',
          countryId: country.id,
          prompt: `What was ${country.name} called ${yearPhrase(period)}?`,
          mapPrompt: null,
          answers: [period.colonialName],
          languageId: null,
          periodId: period.id,
          year: null,
        })
      }
      const year = solePowerYear(country.periods, period)
      if (year === null || powerYears.has(year)) continue
      powerYears.add(year)
      add({
        id: `power:${country.id}:${year}`,
        ask: 'power',
        source: 'period',
        countryId: country.id,
        prompt: `Which power administered ${country.name} in ${year}?`,
        mapPrompt: null,
        answers: [period.power],
        languageId: null,
        periodId: period.id,
        year,
      })
    }
  }

  const roleCount = new Map()
  for (const fact of built) {
    if (fact.ask !== 'role') continue
    const language = facts[fact.countryId].languages.find((item) => item.id === fact.languageId)
    const key = `${language.name}|${fact.answers[0]}`
    roleCount.set(key, (roleCount.get(key) ?? 0) + 1)
  }
  for (const fact of built) {
    if (fact.ask !== 'role') continue
    const language = facts[fact.countryId].languages.find((item) => item.id === fact.languageId)
    const key = `${language.name}|${fact.answers[0]}`
    if (roleCount.get(key) !== 1) continue
    fact.mapPrompt = `Point to the country where ${language.name} is ${ROLE_POINT[fact.answers[0]]}.`
  }

  const peopleCount = new Map()
  for (const country of Object.values(facts)) {
    for (const person of country.peoples) {
      if (person.unpublished) continue
      peopleCount.set(person.name, (peopleCount.get(person.name) ?? 0) + 1)
    }
  }
  for (const fact of built) {
    if (fact.source !== 'people') continue
    const unique = fact.answers.find((name) => peopleCount.get(name) === 1)
    if (!unique) continue
    fact.mapPrompt = `Point to the country that records ${unique}.`
  }

  const periodCount = new Map()
  for (const fact of built) {
    if (fact.ask !== 'period') continue
    periodCount.set(fact.answers[0], (periodCount.get(fact.answers[0]) ?? 0) + 1)
  }
  for (const fact of built) {
    if (fact.ask !== 'period' || periodCount.get(fact.answers[0]) !== 1) continue
    const period = facts[fact.countryId].periods.find((item) => item.id === fact.periodId)
    fact.mapPrompt = `Point to the country called ${fact.answers[0]} ${yearPhrase(period)}.`
  }

  return built
}

function sameNames(got, expected) {
  return [...got].sort().join('|') === [...expected].sort().join('|')
}

function checkStudyFacts(bank) {
  if (bank.length === 0) fail('no study facts')
  const asks = new Set(bank.map((fact) => fact.ask))
  for (const ask of ['role', 'name', 'power', 'period']) {
    if (!asks.has(ask)) fail(`no study fact asks for a ${ask}`)
  }
  if (!bank.some((fact) => fact.mapPrompt)) fail('no study fact can be pointed on the map')

  for (const fact of bank) {
    const country = facts[fact.countryId]
    if (!country) {
      fail(`study fact ${fact.id} points at an unknown country`)
      continue
    }
    if (!fact.prompt || !Array.isArray(fact.answers) || fact.answers.length === 0) {
      fail(`${fact.id} needs a prompt and answers`)
    }
    const texts = [fact.prompt, fact.mapPrompt ?? '', ...fact.answers]
    if (texts.some((text) => String(text).includes('%'))) fail(`${fact.id} asks for a percentage`)

    if (fact.ask === 'role') {
      const language = country.languages.find((item) => item.id === fact.languageId)
      if (!language || fact.answers.length !== 1 || fact.answers[0] !== language.role) {
        fail(`${fact.id} role does not match the record`)
      }
    }
    if (fact.source === 'official') {
      const official = country.languages
        .filter((language) => language.role === 'official')
        .map((language) => language.name)
      if (!sameNames(fact.answers, official)) fail(`${fact.id} official names do not match the record`)
    }
    if (fact.source === 'people') {
      const names = country.peoples.filter((person) => !person.unpublished).map((person) => person.name)
      if (names.length === 0 || !sameNames(fact.answers, names)) {
        fail(`${fact.id} people names do not match the record`)
      }
    }
    if (fact.ask === 'power') {
      const powers = typeof fact.year === 'number' ? activePowers(country.periods, fact.year) : []
      const period = country.periods.find((item) => item.id === fact.periodId)
      if (!period || powers.length !== 1 || powers[0] !== fact.answers[0]) {
        fail(`${fact.id} power does not match the record`)
      }
    }
    if (fact.ask === 'period') {
      const period = country.periods.find((item) => item.id === fact.periodId)
      if (!period || !period.power || period.colonialName !== fact.answers[0]) {
        fail(`${fact.id} period name does not match the record`)
      }
    }
  }

  const ngaEnglish = bank.find((fact) => fact.id === 'role:nga-english')
  if (!ngaEnglish || ngaEnglish.answers[0] !== 'official') fail('NGA English should be an official role')
  const tza = bank.find((fact) => fact.id === 'name:TZA')
  if (!tza || !tza.answers.includes('Swahili') || !tza.answers.includes('English')) {
    fail('TZA should accept Swahili and English')
  }
  if (bank.some((fact) => fact.id === 'people:TZA')) fail('TZA has no published people count to ask')
  const ngaPeople = bank.find((fact) => fact.id === 'people:NGA')
  if (!ngaPeople || !ngaPeople.answers.includes('Hausa')) fail('NGA should ask for a people name')
  const senPower = bank.find((fact) => fact.countryId === 'SEN' && fact.ask === 'power')
  if (!senPower || senPower.answers[0] !== 'France') fail('SEN power question should answer France')
  const senPeriod = bank.find((fact) => fact.id === 'period:sen-aof')
  if (!senPeriod || senPeriod.answers[0] !== 'Afrique-Occidentale française') {
    fail('SEN should ask for the French West Africa name')
  }
}
