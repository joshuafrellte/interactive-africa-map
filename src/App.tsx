import { useRef, useState } from 'react'
import { Button } from '@pixelore/react'
import { AfricaMap, type AfricaMapHandle } from './map/AfricaMap.tsx'
import { CountryPanel } from './panel/CountryPanel.tsx'
import { YEAR_START } from './data/administration.ts'
import { YearBar } from './year/YearBar.tsx'
import type { SelectedCountry } from './countries.ts'

export function App() {
  const mapRef = useRef<AfricaMapHandle>(null)
  const [country, setCountry] = useState<SelectedCountry | null>(null)
  const [year, setYear] = useState(YEAR_START)

  return (
    <div className="app">
      <header className="hud">
        <h1>Interactive Africa Map</h1>
        <Button asChild className="press-button" size="sm" variant="accent">
          <button type="button" onClick={() => mapRef.current?.resetView()}>
            Reset view
          </button>
        </Button>
      </header>
      <YearBar year={year} onYear={setYear} />
      <AfricaMap ref={mapRef} year={year} onSelect={setCountry} />
      <CountryPanel country={country} year={year} />
    </div>
  )
}
