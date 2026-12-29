import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/literata/wght.css'
import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router'
import { Explorer } from './explorer/Explorer'
import { useEar } from './state/store'
import './ui/style.css'

const Sources = lazy(() => import('./sources/Sources'))
// A browser may refuse to store anything. The app still works then.
try {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') useEar.setState({ theme: saved })
} catch { /* starts dark */ }

function App() {
  const theme = useEar(s => s.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* not remembered */ }
  }, [theme])
  return (
    <HashRouter>
      <Routes>
        <Route path="/sources" element={<Suspense fallback={null}><Sources /></Suspense>} />
        <Route path="*" element={<Explorer />} />
      </Routes>
    </HashRouter>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
