import { glottologUrl } from '../data/citations.ts'
import { periodCovers } from '../data/administration.ts'
import type { ColonialPeriod, Country, Language, People, Provenance } from '../data/facts.ts'

const ROLE_LABEL = {
  official: 'OFFICIAL',
  'co-official': 'CO-OFFICIAL',
  major: 'MAJOR',
} as const

const ORIGIN_LABEL = {
  indigenous: 'INDIGENOUS',
  'lingua-franca': 'LINGUA FRANCA',
  'colonial-official': 'COLONIAL OFFICIAL',
  creole: 'CREOLE',
  diaspora: 'DIASPORA',
} as const

const BASIS_LABEL = {
  census: 'CENSUS',
  estimate: 'ESTIMATE',
  'language-proxy': 'LANGUAGE PROXY',
} as const

function formatShare(share: number): string {
  const rounded = Math.round(share * 10) / 10
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
  return `about ${text}%`
}

function years(period: ColonialPeriod): string {
  if (period.startYear === null && period.endYear === null) return 'years not published'
  if (period.startYear === null) return `until ${period.endYear}`
  if (period.endYear === null) return `${period.startYear} onward`
  return `${period.startYear}–${period.endYear}`
}

export function ProvenanceChip({ provenance }: { provenance: Provenance }) {
  const year = provenance.year === null ? 'YEAR NOT PUBLISHED' : String(provenance.year)
  return (
    <p className="chip">
      {BASIS_LABEL[provenance.basis]} · {year} · {provenance.source}
    </p>
  )
}

function ShareBar({ name, share }: { name: string; share: number }) {
  return (
    <div
      className={name === 'OTHER / UNPUBLISHED' ? 'bar bar-remainder' : 'bar'}
      role="img"
      aria-label={`${name}, ${formatShare(share)}`}
    >
      <span style={{ width: `${share}%` }} />
    </div>
  )
}

function LanguageRow({ language, periods }: { language: Language; periods: ColonialPeriod[] }) {
  const period = periods.find((item) => item.id === language.periodId)
  const caption = period
    ? `${period.colonialName ?? period.power}, ${years(period)}`
    : 'period not linked'
  return (
    <section className="fact-row">
      <h3>
        {language.name} · {ROLE_LABEL[language.role]}
      </h3>
      <p className="badge">
        {ORIGIN_LABEL[language.origin]} · {caption}
      </p>
      {language.glottocode ? (
        <p>
          <a className="source-link" href={glottologUrl(language.glottocode)} target="_blank" rel="noreferrer">
            Glottolog 5.4
          </a>
        </p>
      ) : null}
      {language.share !== null && language.provenance ? (
        <>
          {language.provenance.basis === 'language-proxy' ? (
            <p className="proxy-label">LANGUAGE PROXY</p>
          ) : null}
          <p>{formatShare(language.share)}</p>
          <ShareBar name={language.name} share={language.share} />
          <ProvenanceChip provenance={language.provenance} />
        </>
      ) : null}
      <p>{language.history}</p>
    </section>
  )
}

function PeopleChart({ peoples, languages }: { peoples: People[]; languages: Language[] }) {
  const published = peoples.filter((person) => !person.unpublished && person.share !== null)
  if (published.length === 0) return null
  const names = new Map(languages.map((language) => [language.id, language.name]))
  const sum = Math.round(published.reduce((total, person) => total + (person.share ?? 0), 0) * 10) / 10
  const gap = Math.round((100 - sum) * 10) / 10
  return (
    <div className="people-chart">
      {published.map((person) => {
        const linked = person.languageIds
          .map((id) => names.get(id))
          .filter((name): name is string => Boolean(name))
        return (
          <section className="fact-row" key={person.id}>
            {person.provenance?.basis === 'language-proxy' ? (
              <p className="proxy-label">LANGUAGE PROXY</p>
            ) : null}
            <h3>
              {person.name} · {formatShare(person.share ?? 0)}
            </h3>
            <ShareBar name={person.name} share={person.share ?? 0} />
            {person.provenance ? <ProvenanceChip provenance={person.provenance} /> : null}
            {linked.length > 0 ? <p>Languages: {linked.join(', ')}.</p> : null}
          </section>
        )
      })}
      {gap > 0.05 ? (
        <section className="fact-row">
          <h3>OTHER / UNPUBLISHED · {formatShare(gap)}</h3>
          <ShareBar name="OTHER / UNPUBLISHED" share={gap} />
        </section>
      ) : null}
    </div>
  )
}

function PeriodBlock({ period, active }: { period: ColonialPeriod; active: boolean }) {
  const title = period.colonialName ?? period.power ?? 'Period'
  const cities = period.cities.length > 0 ? ` Other cities: ${period.cities.join(', ')}.` : ''
  return (
    <section className={active ? 'fact-row period-now' : 'fact-row'}>
      <h3>
        {title} · {years(period)}
      </h3>
      <p>
        {period.power ? `${period.power}. ` : null}
        {period.capital ? `Capital: ${period.capital}.` : null}
        {cities}
      </p>
      <p>{period.history}</p>
    </section>
  )
}

function activeLine(count: number, year: number): string {
  if (count === 0) return `No period covers ${year}.`
  if (count === 1) return `Active in ${year}.`
  return `More than one period covers ${year}.`
}

export function CountryFacts({ fact, year }: { fact: Country; year: number }) {
  const hasLanguages = fact.languages.length > 0
  const hasPeoples = fact.peoples.length > 0
  const unpublished = hasPeoples && fact.peoples.every((person) => person.unpublished)
  const activeCount = fact.periods.filter((period) => periodCovers(period, year)).length
  return (
    <>
      {!hasLanguages && !hasPeoples ? (
        <p>Language and people facts for this country are not compiled yet.</p>
      ) : null}
      {hasLanguages ? (
        <>
          <h2>Compare</h2>
          <p>{fact.comparison}</p>
          <h2>Languages</h2>
          {fact.languages.map((language) => (
            <LanguageRow key={language.id} language={language} periods={fact.periods} />
          ))}
        </>
      ) : null}
      {hasPeoples ? (
        <>
          <h2>Peoples</h2>
          {unpublished ? <p className="unpublished">NOT PUBLISHED</p> : null}
          <p>{fact.peoplesNote}</p>
          {unpublished ? null : <PeopleChart peoples={fact.peoples} languages={fact.languages} />}
        </>
      ) : hasLanguages ? (
        <>
          <h2>Peoples</h2>
          <p>People counts are not compiled for this country yet.</p>
        </>
      ) : null}
      <h2>Colonial periods</h2>
      <p>{activeLine(activeCount, year)}</p>
      {fact.periods.map((period) => (
        <PeriodBlock key={period.id} period={period} active={periodCovers(period, year)} />
      ))}
    </>
  )
}
