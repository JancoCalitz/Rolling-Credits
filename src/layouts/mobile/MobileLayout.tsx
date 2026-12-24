import { Link, NavLink, Outlet } from 'react-router-dom'
import { NAV_ITEMS } from '../nav'
import { RawgCredit } from '../../components/bits'
import { OfflineNote } from '../../components/OfflineNote'

export function MobileLayout() {
  return (
    <div className="m-shell">
      <header className="m-topbar">
        <Link to="/" className="brand small-brand">
          Rolling <span>Credits</span>
        </Link>
        <Link to="/import" className="m-iconbtn" aria-label="Import from Excel">⇪</Link>
      </header>
      <main className="m-content">
        <OfflineNote />
        <Outlet />
        <RawgCredit />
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
