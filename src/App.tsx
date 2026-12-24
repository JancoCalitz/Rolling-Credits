import { HashRouter, Route, Routes, Link } from 'react-router-dom'
import { isConfigured } from './lib/supabase'
import { useIsMobile } from './lib/useIsMobile'
import { Home } from './pages/Home'
import { Placeholder } from './pages/Placeholder'
import { MobileLayout } from './layouts/mobile/MobileLayout'
import { DesktopLayout } from './layouts/desktop/DesktopLayout'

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

function Routed() {
  const isMobile = useIsMobile()
  const Layout = isMobile ? MobileLayout : DesktopLayout
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="add" element={<Placeholder title="Add game" note="Coming in build step 3." />} />
        <Route path="stats" element={<Placeholder title="Stats" note="Coming in build step 6." />} />
        <Route path="import" element={<Placeholder title="Import" note="Coming in build step 2." />} />
        <Route path="*" element={<section className="page"><h2>Not found</h2><Link to="/">Go home</Link></section>} />
      </Route>
    </Routes>
  )
}

export function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <HashRouter>
      <Routed />
    </HashRouter>
  )
}
