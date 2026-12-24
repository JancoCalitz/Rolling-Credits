import { Link, NavLink, Outlet } from 'react-router-dom'
import { NAV_ITEMS } from '../nav'

export function MobileLayout() {
  return (
    <div className="m-shell">
      <header className="m-topbar">
        <Link to="/" className="brand small-brand">
          Rolling <span>Credits</span>
        </Link>
        <Link to="/account" className="m-iconbtn" aria-label="Account and import">⚙</Link>
      </header>
      <main className="m-content">
        <Outlet />
      </main>
      <nav className="m-bottomnav" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end className="m-navlink">
            <span className="m-navicon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
