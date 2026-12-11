import {
  administrationIndex,
  languageLegend,
  legendFor,
  officialLanguageIndex,
  YEAR_MAX,
  YEAR_MIN,
} from '../data/administration.ts'
import { facts } from '../data/facts.ts'

export type MapMode = 'colonial' | 'languages'

type YearBarProps = {
  year: number
  mode: MapMode
  onYear: (year: number) => void
  onMode: (mode: MapMode) => void
}

export function YearBar({ year, mode, onYear, onMode }: YearBarProps) {
  const entries =
    mode === 'languages'
      ? languageLegend(Object.values(facts).map((fact) => officialLanguageIndex(fact.languages)))
      : legendFor(Object.values(facts).map((fact) => administrationIndex(fact.periods, year)))
  return (
    <section className="year-bar" aria-label={mode === 'languages' ? 'Official languages' : 'Colonial year'}>
      <div className="mode-row">
        <button
          type="button"
          className="press-button mode-button"
          aria-pressed={mode === 'colonial'}
          onClick={() => onMode('colonial')}
        >
          Colonial
        </button>
        <button
          type="button"
          className="press-button mode-button"
          aria-pressed={mode === 'languages'}
          onClick={() => onMode('languages')}
        >
          Languages
        </button>
      </div>
      {mode === 'colonial' ? (
        <>
          <div className="year-row">
            <p className="year-label">{year}</p>
            <input
              className="year-slider"
              type="range"
              min={YEAR_MIN}
              max={YEAR_MAX}
              step={1}
              value={year}
              aria-valuemin={YEAR_MIN}
              aria-valuemax={YEAR_MAX}
              aria-valuenow={year}
              aria-label="Year"
              onChange={(event) => onYear(Number(event.target.value))}
            />
          </div>
          <p className="year-note">The color changes when a period starts or ends. It does not blend.</p>
        </>
      ) : (
        <p className="year-note">
          A country is colored only when it has one official language. More than one official language stays the paper color.
        </p>
      )}
      <ul className="legend">
        {entries.map((entry) => (
          <li key={entry.label}>
            <span className="swatch" style={{ background: entry.color }} />
            {entry.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
