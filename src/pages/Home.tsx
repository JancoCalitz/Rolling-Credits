import { useAuth } from '../auth/AuthProvider'

/** Placeholder until the shelf is built (build step 3). */
export function Home() {
  const { session } = useAuth()
  return (
    <section className="page">
      <h2>Home</h2>
      <p className="muted">Signed in as {session?.user.email}. The shelf arrives in build step 3.</p>
    </section>
  )
}
