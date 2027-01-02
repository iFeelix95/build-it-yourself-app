import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/archivo/wdth-italic.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource-variable/dm-sans/opsz.css'
import './landing.css'
import ScrollLanding from './ScrollLanding'
import { uebernimmNeueVersion } from '../utils/offline'

uebernimmNeueVersion()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ScrollLanding />
  </React.StrictMode>,
)
