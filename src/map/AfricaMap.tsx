import { forwardRef, useImperativeHandle, useRef } from 'react'
import { Layer, Map, Source, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre'
import type { Map as MaplibreMap } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { SelectedCountry } from '../countries.ts'

const HOME = { longitude: 17, latitude: 2, zoom: 2.3 }
const FLASH_MS = 100
const MOVE_MS = 400

const mapStyle = {
  version: 8 as const,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background' as const,
      paint: { 'background-color': '#8fd3ff' },
    },
  ],
}

type AfricaMapProps = {
  onSelect: (country: SelectedCountry | null) => void
}

export type AfricaMapHandle = {
  resetView: () => void
}

function featureId(feature: { id?: string | number }): string | null {
  if (feature.id === undefined || feature.id === null) return null
  return String(feature.id)
}

function moveToBounds(map: MaplibreMap, box: { minX: number; minY: number; maxX: number; maxY: number }) {
  const sw: [number, number] = [box.minX, box.minY]
  const ne: [number, number] = [box.maxX, box.maxY]
  const swPx = map.project(sw)
  const nePx = map.project(ne)
  const pixelW = Math.abs(nePx.x - swPx.x)
  const pixelH = Math.abs(nePx.y - swPx.y)
  const tiny = pixelW < 48 || pixelH < 48
  const view = map.getBounds()
  const offscreen = !view.contains(sw) || !view.contains(ne)
  if (!tiny && !offscreen) return

  let zoom = map.getZoom()
  if (tiny) {
    const smaller = Math.max(Math.min(pixelW, pixelH), 1)
    zoom = Math.min(zoom + Math.log2(80 / smaller), 6)
  }

  map.easeTo({
    center: [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2],
    zoom,
    duration: MOVE_MS,
    essential: false,
  })
}

export const AfricaMap = forwardRef<AfricaMapHandle, AfricaMapProps>(function AfricaMap(
  { onSelect },
  ref,
) {
  const mapRef = useRef<MapRef>(null)
  const hoveredId = useRef<string | null>(null)
  const selectedId = useRef<string | null>(null)
  const flashTimer = useRef<number | null>(null)

  function clearState(id: string | null, state: { hover?: boolean; selected?: boolean; flash?: boolean }) {
    const map = mapRef.current?.getMap()
    if (!map || !id || !map.getSource('africa')) return
    map.setFeatureState({ source: 'africa', id }, state)
  }

  useImperativeHandle(ref, () => ({
    resetView() {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
      clearState(hoveredId.current, { hover: false })
      clearState(selectedId.current, { selected: false, flash: false })
      hoveredId.current = null
      selectedId.current = null
      onSelect(null)
      mapRef.current?.getMap().easeTo({
        center: [HOME.longitude, HOME.latitude],
        zoom: HOME.zoom,
        duration: MOVE_MS,
        essential: false,
      })
    },
  }))

  function onMouseMove(event: MapLayerMouseEvent) {
    const map = mapRef.current?.getMap()
    if (!map) return
    const next = event.features?.[0]
    const nextId = next ? featureId(next) : null
    if (hoveredId.current && hoveredId.current !== nextId) {
      clearState(hoveredId.current, { hover: false })
    }
    if (nextId && nextId !== hoveredId.current) {
      map.setFeatureState({ source: 'africa', id: nextId }, { hover: true })
    }
    hoveredId.current = nextId
    map.getCanvas().style.cursor = nextId ? 'pointer' : ''
  }

  function onMouseLeave() {
    clearState(hoveredId.current, { hover: false })
    hoveredId.current = null
    const map = mapRef.current?.getMap()
    if (map) map.getCanvas().style.cursor = ''
  }

  function onClick(event: MapLayerMouseEvent) {
    const map = mapRef.current?.getMap()
    const feature = event.features?.[0]
    if (!map || !feature) return
    const id = featureId(feature)
    const name = feature.properties?.name
    if (!id || typeof name !== 'string') return

    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
    if (selectedId.current && selectedId.current !== id) {
      clearState(selectedId.current, { selected: false, flash: false })
    }
    selectedId.current = id
    map.setFeatureState({ source: 'africa', id }, { selected: true, flash: true })
    flashTimer.current = window.setTimeout(() => {
      clearState(id, { flash: false })
    }, FLASH_MS)

    onSelect({
      id,
      name,
      disputed: feature.properties?.disputed === true,
    })
    const minX = Number(feature.properties?.minX)
    const minY = Number(feature.properties?.minY)
    const maxX = Number(feature.properties?.maxX)
    const maxY = Number(feature.properties?.maxY)
    if ([minX, minY, maxX, maxY].every(Number.isFinite)) {
      moveToBounds(map, { minX, minY, maxX, maxY })
    }
  }

  return (
    <div className="map-wrap">
      <Map
        ref={mapRef}
        initialViewState={HOME}
        mapStyle={mapStyle}
        workerUrl={maplibreWorkerUrl}
        interactiveLayerIds={['countries-fill']}
        dragRotate={false}
        pitchWithRotate={false}
        attributionControl={{ compact: false, customAttribution: 'Natural Earth' }}
        onLoad={() => {
          mapRef.current?.getMap().touchZoomRotate.disableRotation()
        }}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        onClick={onClick}
        style={{ width: '100%', height: '100%' }}
      >
        <Source id="africa" type="geojson" data="/geo/africa.json" promoteId="id">
          <Layer
            id="countries-fill"
            type="fill"
            paint={{
              'fill-color': [
                'case',
                ['boolean', ['feature-state', 'flash'], false],
                '#ffec27',
                ['boolean', ['feature-state', 'selected'], false],
                '#00e436',
                '#fff1e8',
              ],
            }}
          />
          <Layer
            id="countries-line"
            type="line"
            paint={{
              'line-color': '#1a1c2c',
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                4,
                ['boolean', ['feature-state', 'selected'], false],
                3,
                1.5,
              ],
            }}
          />
        </Source>
      </Map>
    </div>
  )
})
