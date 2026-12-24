import { NavLink, Outlet } from 'react-router-dom'
import { NAV_ITEMS } from '../nav'
import { useAuth } from '../../auth/AuthProvider'

export function DesktopLayout() {
  const { session, signOut } = useAuth()
  return (
    <div className="d-shell">
      <aside className="d-sidebar">
        <h1 className="brand">
          Rolling <span>Credits</span>
        </h1>
        <nav aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end className="d-navlink">
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </NavLink>
          ))}
          <NavLink to="/import" className="d-navlink">
            <span aria-hidden="true">⇪</span> Import
          </NavLink>
        </nav>
        <div className="d-sidebar-foot">
          <p className="muted small">{session?.user.email}</p>
          <button className="btn-ghost" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="d-content">
        <Outlet />
      </main>
    </div>
  )
}
