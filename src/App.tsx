import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes, Link } from 'react-router-dom'
import { isConfigured } from './lib/supabase'
import { useIsMobile } from './lib/useIsMobile'
import { GamesProvider, useGames } from './data/GamesProvider'
import { MobileLayout } from './layouts/mobile/MobileLayout'
import { MobileHome } from './layouts/mobile/MobileHome'
import { MobileEditPage, MobileGamePage } from './layouts/mobile/MobilePages'
import { DesktopLayout } from './layouts/desktop/DesktopLayout'
import { DesktopAddPage, DesktopHome } from './layouts/desktop/DesktopHome'
import { CreditsRoll } from './components/CreditsRoll'

// SheetJS is large: load the import page (and stats) only when opened.
const ImportPage = lazy(() => import('./pages/Import'))
const StatsPage = lazy(() => import('./pages/Stats'))

function NotConfigured() {
  return (
    <main className="center-page">
      <div className="card">
        <h1 className="brand">Rolling <span>Credits</span></h1>
        <p className="error">
          Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local
          (or as GitHub repository variables for the deployed site).
        </p>
      </div>
    </main>
  )
}

const notFound = <section className="page"><h2>Not found</h2><Link to="/">Go home</Link></section>
const loadingPage = <section className="page"><p className="muted">Loading…</p></section>

function Routed() {
  const isMobile = useIsMobile()
  const shared = (
    <>
      <Route path="import" element={<Suspense fallback={loadingPage}><ImportPage /></Suspense>} />
      <Route path="stats" element={<Suspense fallback={loadingPage}><StatsPage /></Suspense>} />
      <Route path="*" element={notFound} />
    </>
  )
  return isMobile ? (
    <Routes>
      <Route element={<MobileLayout />}>
        <Route index element={<MobileHome />} />
        <Route path="add" element={<MobileEditPage />} />
        <Route path="game/:id" element={<MobileGamePage />} />
        <Route path="game/:id/edit" element={<MobileEditPage />} />
        {shared}
      </Route>
    </Routes>
  ) : (
    <Routes>
      <Route element={<DesktopLayout />}>
        <Route index element={<DesktopHome />} />
        <Route path="add" element={<DesktopAddPage />} />
        <Route path="game/:id" element={<DesktopHome />} />
        <Route path="game/:id/edit" element={<DesktopHome />} />
        {shared}
      </Route>
    </Routes>
  )
}

function Credits() {
  const { rolling, stopRolling } = useGames()
  return rolling ? <CreditsRoll key={rolling.id} game={rolling} onDone={stopRolling} /> : null
}

export function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <GamesProvider>
      <HashRouter>
        <Routed />
        <Credits />
      </HashRouter>
    </GamesProvider>
  )
}
