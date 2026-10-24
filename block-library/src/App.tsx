import { useEffect, useState } from 'react'
import { GalleryPage } from './pages/GalleryPage'
import { PanelApp } from './panel/PanelApp'
import './styles/tokens.css'
import './motion/number-pop-in.css'
import './motion/block-rise.css'
import './motion/dash-exit.css'
import './motion/chart-grow.css'
import './motion/text-swap.css'

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash || '#/')
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  if (hash === '#/gallery' || hash.startsWith('#/gallery?')) return <GalleryPage />
  return <PanelApp hash={hash} />
}
