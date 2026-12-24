import { Suspense, type ReactNode } from 'react'
import { createHashRouter, Link, RouterProvider } from 'react-router-dom'
import { isConfigured } from './lib/supabase'
import { useIsMobile } from './lib/useIsMobile'
import { GamesProvider, useGames } from './data/GamesProvider'
import { MobileLayout } from './layouts/mobile/MobileLayout'
import { MobileHome } from './layouts/mobile/MobileHome'
import { MobileEditPage, MobileGamePage } from './layouts/mobile/MobilePages'
import { DesktopLayout } from './layouts/desktop/DesktopLayout'
import { DesktopAddPage, DesktopHome } from './layouts/desktop/DesktopHome'
import { CreditsRoll } from './components/CreditsRoll'
import { MilestoneToast } from './components/MilestoneToast'
import { RouteError } from './components/RouteError'
import { lazyPage } from './lib/lazyPage'

// SheetJS is large: load the import page (and the other extras) only when opened.
const ImportPage = lazyPage(() => import('./pages/Import'))
const StatsPage = lazyPage(() => import('./pages/Stats'))
const ReviewPage = lazyPage(() => import('./pages/Review'))
const TimelinePage = lazyPage(() => import('./pages/Timeline'))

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

/** Pick the phone or PC component by screen width (updates live on resize). */
function ByLayout({ phone, pc }: { phone: ReactNode; pc: ReactNode }) {
  return <>{useIsMobile() ? phone : pc}</>
}

const loadingPage = <section className="page"><p className="muted">Loading…</p></section>
const suspended = (page: ReactNode) => <Suspense fallback={loadingPage}>{page}</Suspense>

// A data router (rather than <HashRouter>) is what enables view transitions between pages.
const router = createHashRouter([
  {
    path: 'review/:year',
    element: <Suspense fallback={<div className="rv" />}><ReviewPage /></Suspense>,
    errorElement: <RouteError />,
  },
  {
    element: <ByLayout phone={<MobileLayout />} pc={<DesktopLayout />} />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <ByLayout phone={<MobileHome />} pc={<DesktopHome />} /> },
      { path: 'add', element: <ByLayout phone={<MobileEditPage />} pc={<DesktopAddPage />} /> },
      { path: 'game/:id', element: <ByLayout phone={<MobileGamePage />} pc={<DesktopHome />} /> },
      { path: 'game/:id/edit', element: <ByLayout phone={<MobileEditPage />} pc={<DesktopHome />} /> },
      { path: 'import', element: suspended(<ImportPage />) },
      { path: 'stats', element: suspended(<StatsPage />) },
      { path: 'timeline', element: suspended(<TimelinePage />) },
      { path: '*', element: <section className="page"><h2>Not found</h2><Link to="/">Go home</Link></section> },
    ],
  },
])

function Credits() {
  const { rolling, stopRolling } = useGames()
  return rolling ? <CreditsRoll key={rolling.id} game={rolling} onDone={stopRolling} /> : null
}

export function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <GamesProvider>
      <RouterProvider router={router} />
      <Credits />
      <MilestoneToast />
    </GamesProvider>
  )
}
