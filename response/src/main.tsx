import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-400-italic.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-sans-condensed/latin-700.css'
import '@fontsource/courier-prime/latin-400.css'
import '@fontsource/courier-prime/latin-700.css'
import './index.css'
import App from './App.tsx'

// These faces first appear in the evidence view. Load them while online so
// the built-in exercise can still be opened after disconnecting.
for (const face of ['400 17px "Courier Prime"', '700 17px "Courier Prime"', 'italic 400 17px "IBM Plex Sans"']) {
  void document.fonts.load(face).catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
