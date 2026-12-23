import { redirect } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { getProfileByClerkId } from '@/lib/db/queries'
import Link from 'next/link'

const NAV_ITEMS = [
  { href: '/admin',          label: 'OVERVIEW' },
  { href: '/admin/problems', label: 'PROBLEMS' },
  { href: '/admin/users',    label: 'USERS' },
  { href: '/admin/runs',     label: 'MATCH RUNS' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const profile = await getProfileByClerkId(userId)
  if (!profile || profile.role !== 'admin') redirect('/dashboard')

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Admin nav */}
      <nav style={{
        borderBottom: '1px solid var(--line)',
        padding: '0 32px', height: '52px',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{
            fontFamily: 'var(--font-display)', fontSize: '20px',
            fontWeight: 800, letterSpacing: '0.18em',
            color: 'var(--text)', textDecoration: 'none',
          }}>ATLAS</Link>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            color: 'var(--red)', letterSpacing: '0.1em',
            borderLeft: '1px solid var(--line-bright)', paddingLeft: '12px',
          }}>ADMIN</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {NAV_ITEMS.map(item => (
            <Link key={item.href} href={item.href} style={{
              fontFamily: 'var(--font-mono)', fontSize: '10px',
              color: 'var(--text-3)', letterSpacing: '0.08em',
              textDecoration: 'none',
            }}>{item.label}</Link>
          ))}
          <Link href="/dashboard" style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            color: 'var(--text-3)', letterSpacing: '0.08em',
            textDecoration: 'none', borderLeft: '1px solid var(--line)',
            paddingLeft: '20px',
          }}>← EXIT ADMIN</Link>
        </div>
      </nav>
      {children}
    </div>
  )
}
