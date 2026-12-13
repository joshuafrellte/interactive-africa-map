import { useEffect, useRef, useState } from 'react'
import { Button } from '@pixelore/react'
import { AfricaMap, type AfricaMapHandle } from './map/AfricaMap.tsx'
import { CountryPanel } from './panel/CountryPanel.tsx'
import { SourcesPanel } from './panel/SourcesPanel.tsx'
import { YEAR_START } from './data/administration.ts'
import { CountrySearch } from './search/CountrySearch.tsx'
import { applyMute, playConfirm, playTick, readMuted } from './sound/blips.ts'
import { StudyPanel } from './study/StudyPanel.tsx'
import { YearBar, type MapMode } from './year/YearBar.tsx'
import type { SelectedCountry } from './countries.ts'

const PANEL_START = 320
const PANEL_MIN = 240
const MAP_MIN = 280
const SPLITTER = 16
const WIDE_QUERY = '(min-width: 801px)'
const SHEET_PEEK = 96

type PanelView = 'country' | 'study' | 'sources'

function clampPanel(width: number, total: number): number {
  const max = Math.max(0, total - MAP_MIN - SPLITTER)
  const min = Math.min(PANEL_MIN, max)
  const snapped = Math.round(width / 4) * 4
  return Math.min(Math.max(snapped, min), max)
}

function sheetHeight(step: number, total: number): number {
  const half = Math.max(SHEET_PEEK, Math.round(total / 2 / 4) * 4)
  const high = Math.max(half, Math.round((total - 48) / 4) * 4)
  return [SHEET_PEEK, half, high][step] ?? half
}

export function App() {
  const mapRef = useRef<AfricaMapHandle>(null)
  const workspaceRef = useRef<HTMLDivElement>(null)
  const dragWidth = useRef<number | null>(null)
  const sheetDrag = useRef<{ y: number; moved: boolean } | null>(null)
  const skipSheetClick = useRef(false)
  const pointRef = useRef<(id: string) => boolean>(() => false)
  const [country, setCountry] = useState<SelectedCountry | null>(null)
  const [year, setYear] = useState(YEAR_START)
  const [mode, setMode] = useState<MapMode>('colonial')
  const [panelWidth, setPanelWidth] = useState(PANEL_START)
  const [panelMax, setPanelMax] = useState(PANEL_START)
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_QUERY).matches)
  const [dragging, setDragging] = useState(false)
  const [view, setView] = useState<PanelView>('country')
  const [muted, setMuted] = useState(readMuted)
  const [sheetStep, setSheetStep] = useState(1)
  const [workspaceHeight, setWorkspaceHeight] = useState(0)

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY)
    const onChange = () => setWide(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace) return
    const fit = () => {
      setWorkspaceHeight(workspace.clientHeight)
      if (!wide) return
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
  }, [panelWidth, wide, sheetStep, workspaceHeight])

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const button = target.closest('button')
      if (!button || button.dataset.sound) return
      playTick()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  function setWidthFromPointer(clientX: number) {
    const workspace = workspaceRef.current
    const origin = dragWidth.current
    if (!workspace || origin === null) return
    const delta = origin - clientX
    dragWidth.current = clientX
    setPanelWidth((width) => clampPanel(width + delta, workspace.clientWidth))
  }

  function chooseCountry(next: SelectedCountry) {
    setCountry(next)
    mapRef.current?.focus(next.id)
    const answered = view === 'study' && pointRef.current(next.id)
    if (!answered) playConfirm()
  }

  function toggleMute() {
    if (!muted) playTick()
    applyMute(!muted)
    setMuted((value) => !value)
  }

  function openView(next: PanelView) {
    setView((current) => (current === next ? 'country' : next))
  }

  const sheet = sheetHeight(sheetStep, workspaceHeight)

  return (
    <div className={dragging ? 'app resizing' : 'app'}>
      <header className="hud">
        <h1>Interactive Africa Map</h1>
        <div className="hud-actions">
          <button
            type="button"
            className="press-button mode-button"
            aria-pressed={view === 'study'}
            onClick={() => openView('study')}
          >
            Study
          </button>
          <button
            type="button"
            className="press-button mode-button"
            aria-pressed={view === 'sources'}
            onClick={() => openView('sources')}
          >
            Sources
          </button>
          <button
            type="button"
            className="press-button mode-button"
            data-sound="mute"
            aria-pressed={muted}
            onClick={toggleMute}
          >
            Mute
          </button>
          <Button asChild className="press-button" size="sm" variant="accent">
            <button type="button" onClick={() => mapRef.current?.resetView()}>
              Reset view
            </button>
          </Button>
        </div>
      </header>
      <YearBar year={year} mode={mode} onYear={setYear} onMode={setMode} />
      <CountrySearch onPick={chooseCountry} />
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
            if (!next) return
            const answered = view === 'study' && pointRef.current(next.id)
            if (!answered) playConfirm()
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
        <div className="panel-slot" style={wide ? undefined : { height: sheet }}>
          {wide ? null : (
            <button
              type="button"
              className="sheet-handle"
              aria-label={sheetStep === 2 ? 'Lower the panel' : 'Raise the panel'}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId)
                sheetDrag.current = { y: event.clientY, moved: false }
              }}
              onPointerMove={(event) => {
                const drag = sheetDrag.current
                if (!drag) return
                if (Math.abs(event.clientY - drag.y) > 8) drag.moved = true
              }}
              onPointerUp={(event) => {
                const drag = sheetDrag.current
                sheetDrag.current = null
                if (!drag?.moved) return
                skipSheetClick.current = true
                const delta = drag.y - event.clientY
                if (delta > 24) setSheetStep((step) => Math.min(step + 1, 2))
                else if (delta < -24) setSheetStep((step) => Math.max(step - 1, 0))
              }}
              onClick={() => {
                if (skipSheetClick.current) {
                  skipSheetClick.current = false
                  return
                }
                setSheetStep((step) => (step === 2 ? 0 : step + 1))
              }}
            >
              {sheetStep === 2 ? 'Lower' : 'Raise'}
            </button>
          )}
          {view === 'study' ? <StudyPanel pointRef={pointRef} /> : null}
          {view === 'sources' ? <SourcesPanel /> : null}
          {view === 'country' ? <CountryPanel country={country} year={year} /> : null}
        </div>
      </div>
    </div>
  )
}
