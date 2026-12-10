import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import '@fontsource/press-start-2p/index.css'
import '@fontsource/vt323/index.css'
import '@pixelore/react/styles.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles/pixel.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
