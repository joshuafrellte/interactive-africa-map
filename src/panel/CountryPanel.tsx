import { Card, CardContent, CardHeader, CardTitle } from '@pixelore/react'
import type { SelectedCountry } from '../countries.ts'
import { facts } from '../data/facts.ts'
import { CountryFacts } from './facts.tsx'

type CountryPanelProps = {
  country: SelectedCountry | null
  year: number
}

export function CountryPanel({ country, year }: CountryPanelProps) {
  const fact = country ? facts[country.id] : undefined
  return (
    <aside className="panel" aria-live="polite">
      <Card>
        <CardHeader>
          <CardTitle className="panel-title">{country ? country.name : 'Africa'}</CardTitle>
        </CardHeader>
        <CardContent className="panel-copy">
          {country?.disputed ? <p className="disputed">Disputed territory.</p> : null}
          {!country ? <p>Select a country on the map.</p> : null}
          {country && !fact ? <p>Facts for this country are not on the map yet.</p> : null}
          {fact ? <CountryFacts fact={fact} year={year} /> : null}
        </CardContent>
      </Card>
    </aside>
  )
}
