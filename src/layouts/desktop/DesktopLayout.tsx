import { NavLink, Outlet } from 'react-router-dom'
import { NAV_ITEMS } from '../nav'

export function DesktopLayout() {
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
      </aside>
      <main className="d-content">
        <Outlet />
      </main>
    </div>
  )
}
