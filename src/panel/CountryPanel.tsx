import { Card, CardContent, CardHeader, CardTitle } from '@pixelore/react'
import type { SelectedCountry } from '../countries.ts'

type CountryPanelProps = {
  country: SelectedCountry | null
}

export function CountryPanel({ country }: CountryPanelProps) {
  return (
    <aside className="panel" aria-live="polite">
      <Card>
        <CardHeader>
          <CardTitle className="panel-title">{country ? country.name : 'Africa'}</CardTitle>
        </CardHeader>
        <CardContent className="panel-copy">
          {country ? (
            <>
              {country.disputed ? <p className="disputed">Disputed territory.</p> : null}
              <p>Facts for this country arrive in the next stage.</p>
            </>
          ) : (
            <p>Select a country on the map.</p>
          )}
        </CardContent>
      </Card>
    </aside>
  )
}
