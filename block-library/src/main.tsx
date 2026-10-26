import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { installKioskGuards } from './kiosk/installKioskGuards'
import './kiosk/kiosk.css'

installKioskGuards()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
