import { administrationIndex, legendFor, YEAR_MAX, YEAR_MIN } from '../data/administration.ts'
import { facts } from '../data/facts.ts'

type YearBarProps = {
  year: number
  onYear: (year: number) => void
}

export function YearBar({ year, onYear }: YearBarProps) {
  const entries = legendFor(
    Object.values(facts).map((fact) => administrationIndex(fact.periods, year)),
  )
  return (
    <section className="year-bar" aria-label="Colonial year">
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
