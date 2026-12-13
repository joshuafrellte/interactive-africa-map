import { useEffect, useRef, useState } from 'react'
import { Button } from '@pixelore/react'
import { AfricaMap, type AfricaMapHandle } from './map/AfricaMap.tsx'
import { CountryPanel } from './panel/CountryPanel.tsx'
import { YEAR_START } from './data/administration.ts'
import { StudyPanel } from './study/StudyPanel.tsx'
import { YearBar, type MapMode } from './year/YearBar.tsx'
import type { SelectedCountry } from './countries.ts'

const PANEL_START = 320
const PANEL_MIN = 240
const MAP_MIN = 280
const SPLITTER = 16
const WIDE_QUERY = '(min-width: 801px)'

function clampPanel(width: number, total: number): number {
  const max = Math.max(0, total - MAP_MIN - SPLITTER)
  const min = Math.min(PANEL_MIN, max)
  const snapped = Math.round(width / 4) * 4
  return Math.min(Math.max(snapped, min), max)
}

export function App() {
  const mapRef = useRef<AfricaMapHandle>(null)
  const workspaceRef = useRef<HTMLDivElement>(null)
  const dragWidth = useRef<number | null>(null)
  const [country, setCountry] = useState<SelectedCountry | null>(null)
  const [year, setYear] = useState(YEAR_START)
  const [mode, setMode] = useState<MapMode>('colonial')
  const [panelWidth, setPanelWidth] = useState(PANEL_START)
  const [panelMax, setPanelMax] = useState(PANEL_START)
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_QUERY).matches)
  const [dragging, setDragging] = useState(false)
  const [studying, setStudying] = useState(false)
  const pointRef = useRef<(id: string) => void>(() => {})

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY)
    const onChange = () => setWide(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace || !wide) return
    const fit = () => {
      const max = Math.max(0, workspace.clientWidth - MAP_MIN - SPLITTER)
      setPanelMax(Math.max(PANEL_MIN, max))
      setPanelWidth((width) => clampPanel(width, workspace.clientWidth))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(workspace)
    return () => observer.disconnect()
  }, [wide])

  useEffect(() => {
    mapRef.current?.resize()
  }, [panelWidth, wide])

  function setWidthFromPointer(clientX: number) {
    const workspace = workspaceRef.current
    const origin = dragWidth.current
    if (!workspace || origin === null) return
    const delta = origin - clientX
    dragWidth.current = clientX
    setPanelWidth((width) => clampPanel(width + delta, workspace.clientWidth))
  }

  return (
    <div className={dragging ? 'app resizing' : 'app'}>
      <header className="hud">
        <h1>Interactive Africa Map</h1>
        <div className="hud-actions">
          <button
            type="button"
            className="press-button mode-button"
            aria-pressed={studying}
            onClick={() => setStudying((open) => !open)}
          >
            Study
          </button>
          <Button asChild className="press-button" size="sm" variant="accent">
            <button type="button" onClick={() => mapRef.current?.resetView()}>
              Reset view
            </button>
          </Button>
        </div>
      </header>
      <YearBar year={year} mode={mode} onYear={setYear} onMode={setMode} />
      <div
        className="workspace"
        ref={workspaceRef}
        style={wide ? { gridTemplateColumns: `minmax(0, 1fr) ${SPLITTER}px ${panelWidth}px` } : undefined}
      >
        <AfricaMap
          ref={mapRef}
          year={year}
          mode={mode}
          onSelect={(next) => {
            setCountry(next)
            if (next && studying) pointRef.current(next.id)
          }}
        />
        {wide ? (
          <div
            className="splitter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the map and the panel"
            aria-valuemin={PANEL_MIN}
            aria-valuemax={panelMax}
            aria-valuenow={panelWidth}
            tabIndex={0}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              dragWidth.current = event.clientX
              setDragging(true)
            }}
            onPointerMove={(event) => {
              if (dragWidth.current === null) return
              setWidthFromPointer(event.clientX)
            }}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
              }
              dragWidth.current = null
              setDragging(false)
            }}
            onKeyDown={(event) => {
              const workspace = workspaceRef.current
              if (!workspace) return
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              const step = event.key === 'ArrowLeft' ? 16 : -16
              setPanelWidth((width) => clampPanel(width + step, workspace.clientWidth))
            }}
          />
        ) : null}
        {studying ? <StudyPanel pointRef={pointRef} /> : <CountryPanel country={country} year={year} />}
      </div>
    </div>
  )
}
