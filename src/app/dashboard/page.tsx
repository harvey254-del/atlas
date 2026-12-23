import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getProfileByClerkId, getTeamsForUser } from '@/lib/db/queries'
import DashboardClient from '@/components/dashboard/DashboardClient'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const profile = await getProfileByClerkId(userId)
  if (!profile) redirect('/onboarding')
  if (!profile.onboarding_complete) redirect('/onboarding')

  const teams = await getTeamsForUser(profile.id)
  const activeTeams = teams.filter((t: any) => t.teams?.status === 'active')

  const pending = 0  // will be computed client-side via realtime hook
  const embedded = !!profile.embedding_id

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{
        borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--bg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', borderLeft: '1px solid var(--line-bright)', paddingLeft: '12px', letterSpacing: '0.06em', color: embedded ? 'var(--acc)' : 'var(--amber)' }}>
            {embedded ? '● ACTIVE' : '◌ EMBEDDING...'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/problems" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em', textDecoration: 'none' }}>BROWSE</Link>
          <Link href="/problems/new" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text)', letterSpacing: '0.08em', textDecoration: 'none', padding: '6px 14px', border: '1px solid var(--line-bright)' }}>POST PROBLEM</Link>
          {profile.role === 'admin' && (
            <Link href="/admin" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red)', letterSpacing: '0.08em', textDecoration: 'none', padding: '6px 14px', border: '1px solid var(--red)' }}>ADMIN</Link>
          )}
          <div style={{ width: '30px', height: '30px', background: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 800, color: 'var(--inv)' }}>
            {profile.name.charAt(0).toUpperCase()}
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.12em', marginBottom: '8px' }}>// OPERATOR CONSOLE</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>
            {profile.name.toUpperCase()}
          </h1>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.06em', marginTop: '4px' }}>
            {embedded
              ? `IN POOL // ${profile.skill_domains?.length || 0} DOMAINS`
              : 'COMPUTING EMBEDDING — MATCHES WILL APPEAR SOON'}
          </p>
        </div>

        {/* Stat row — server rendered */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', border: '1px solid var(--line)', marginBottom: '32px' }}>
          {[
            { label: 'PENDING MATCHES',  value: '—',   note: 'loads live', accent: false },
            { label: 'ACTIVE TEAMS',     value: activeTeams.length, accent: false },
            { label: 'AVAILABILITY',     value: `${profile.availability_hours_week}H`, accent: false },
            { label: 'BEHAVIORAL SCORE', value: `${Math.round(profile.behavioral_score * 100)}%`, accent: false },
          ].map((s, i) => (
            <div key={s.label} style={{ padding: '20px 24px', borderRight: i < 3 ? '1px solid var(--line)' : 'none' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', lineHeight: 1, marginBottom: '6px' }}>{s.value}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Client component handles realtime */}
        <DashboardClient profile={profile} initialTeams={teams} />
      </div>
    </div>
  )
}
