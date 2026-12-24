import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'

/** Phone-only page holding account actions and Import (the PC sidebar shows these directly). */
export function Settings() {
  const { session, signOut } = useAuth()
  return (
    <section className="page">
      <h2>Account</h2>
      <p className="muted">{session?.user.email}</p>
      <div className="stack">
        <Link className="btn-ghost" to="/import">Import from Excel</Link>
        <button className="btn-ghost" onClick={signOut}>Sign out</button>
      </div>
    </section>
  )
}
