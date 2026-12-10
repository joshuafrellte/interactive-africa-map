import { useRef, useState } from 'react'
import { Button } from '@pixelore/react'
import { AfricaMap, type AfricaMapHandle } from './map/AfricaMap.tsx'
import { CountryPanel } from './panel/CountryPanel.tsx'
import type { SelectedCountry } from './countries.ts'

export function App() {
  const mapRef = useRef<AfricaMapHandle>(null)
  const [country, setCountry] = useState<SelectedCountry | null>(null)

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
      <AfricaMap ref={mapRef} onSelect={setCountry} />
      <CountryPanel country={country} />
    </div>
  )
}
