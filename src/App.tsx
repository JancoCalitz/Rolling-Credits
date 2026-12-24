import { HashRouter, Route, Routes, Link } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { isConfigured } from './lib/supabase'
import { useIsMobile } from './lib/useIsMobile'
import { Login } from './pages/Login'
import { Home } from './pages/Home'
import { Placeholder } from './pages/Placeholder'
import { Settings } from './pages/Settings'
import { MobileLayout } from './layouts/mobile/MobileLayout'
import { DesktopLayout } from './layouts/desktop/DesktopLayout'

function NotConfigured() {
  return (
    <main className="login">
      <div className="login-card">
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
  const { session, loading } = useAuth()
  const isMobile = useIsMobile()

  if (loading) return <div className="splash" aria-busy="true" />
  if (!session) return <Login />

  const Layout = isMobile ? MobileLayout : DesktopLayout
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="add" element={<Placeholder title="Add game" note="Coming in build step 3." />} />
        <Route path="stats" element={<Placeholder title="Stats" note="Coming in build step 6." />} />
        <Route path="import" element={<Placeholder title="Import" note="Coming in build step 2." />} />
        <Route path="account" element={<Settings />} />
        <Route path="*" element={<section className="page"><h2>Not found</h2><Link to="/">Go home</Link></section>} />
      </Route>
    </Routes>
  )
}

export function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <AuthProvider>
      <HashRouter>
        <Routed />
      </HashRouter>
    </AuthProvider>
  )
}
