import { supabaseAdmin } from '@/lib/supabase/client'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

async function getSystemStats() {
  const [problems, users, teams, runs, pending] = await Promise.all([
    supabaseAdmin.from('problems').select('status', { count: 'exact' }),
    supabaseAdmin.from('user_profiles').select('id', { count: 'exact' }),
    supabaseAdmin.from('teams').select('status', { count: 'exact' }),
    supabaseAdmin.from('match_runs').select('id', { count: 'exact' }),
    supabaseAdmin.from('problems').select('id', { count: 'exact' }).eq('status', 'draft'),
  ])

  const problemsByStatus = (problems.data || []).reduce((acc: Record<string, number>, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1
    return acc
  }, {})

  const teamsByStatus = (teams.data || []).reduce((acc: Record<string, number>, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1
    return acc
  }, {})

  return {
    totalProblems: problems.count || 0,
    totalUsers: users.count || 0,
    totalTeams: teams.count || 0,
    totalRuns: runs.count || 0,
    pendingReview: pending.count || 0,
    problemsByStatus,
    teamsByStatus,
  }
}

async function getRecentActivity() {
  const { data } = await supabaseAdmin
    .from('match_runs')
    .select('*, problems(title, domain)')
    .order('created_at', { ascending: false })
    .limit(8)
  return data || []
}

export default async function AdminPage() {
  const [stats, activity] = await Promise.all([getSystemStats(), getRecentActivity()])

  const STATS = [
    { label: 'TOTAL PROBLEMS',  value: stats.totalProblems,  href: '/admin/problems' },
    { label: 'CONTRIBUTORS',    value: stats.totalUsers,     href: '/admin/users' },
    { label: 'TEAMS FORMED',    value: stats.totalTeams,     href: '/admin/problems' },
    { label: 'MATCH RUNS',      value: stats.totalRuns,      href: '/admin/runs' },
  ]

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: '10px',
        color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px',
      }}>// SYSTEM OVERVIEW</div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontSize: '36px',
          fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em',
        }}>ADMIN CONSOLE</h1>

        {stats.pendingReview > 0 && (
          <Link href="/admin/problems?status=draft" style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            letterSpacing: '0.08em', color: 'var(--amber)',
            border: '1px solid var(--amber)', padding: '6px 14px',
            textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px',
          }}>
            <span style={{ width: '6px', height: '6px', background: 'var(--amber)', display: 'inline-block' }} />
            {stats.pendingReview} PROBLEMS AWAITING REVIEW
          </Link>
        )}
      </div>

      {/* Stat grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
        border: '1px solid var(--line)', marginBottom: '32px',
      }}>
        {STATS.map((s, i) => (
          <Link key={s.label} href={s.href} style={{
            padding: '24px 20px',
            borderRight: i < 3 ? '1px solid var(--line)' : 'none',
            textDecoration: 'none', display: 'block',
            transition: 'background 0.15s',
          }}
            onMouseEnter={(e: any) => e.currentTarget.style.background = 'var(--bg-1)'}
            onMouseLeave={(e: any) => e.currentTarget.style.background = 'transparent'}
          >
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: '40px',
              fontWeight: 800, color: 'var(--text)', lineHeight: 1, marginBottom: '6px',
            }}>{s.value}</div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: '9px',
              color: 'var(--text-3)', letterSpacing: '0.12em',
            }}>{s.label}</div>
          </Link>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Problem status breakdown */}
        <div style={{ border: '1px solid var(--line)', padding: '20px' }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '16px',
          }}>// PROBLEM STATUS</div>
          {Object.entries(stats.problemsByStatus).map(([status, count]) => (
            <div key={status} style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '8px 0',
              borderBottom: '1px solid var(--line)',
            }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '10px',
                color: 'var(--text-2)', letterSpacing: '0.08em',
              }}>{status.toUpperCase().replace('_', ' ')}</span>
              <span style={{
                fontFamily: 'var(--font-display)', fontSize: '20px',
                fontWeight: 800, color: 'var(--text)',
              }}>{count}</span>
            </div>
          ))}
          {Object.keys(stats.problemsByStatus).length === 0 && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
              NO PROBLEMS YET
            </p>
          )}
        </div>

        {/* Recent match runs */}
        <div style={{ border: '1px solid var(--line)', padding: '20px' }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '16px',
          }}>// RECENT MATCH RUNS</div>
          {activity.map((run: any) => (
            <div key={run.id} style={{
              padding: '8px 0', borderBottom: '1px solid var(--line)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                <span style={{
                  fontFamily: 'var(--font-body)', fontSize: '12px',
                  fontWeight: 400, color: 'var(--text)',
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap', maxWidth: '200px',
                }}>
                  {run.problems?.title || 'Unknown problem'}
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: '10px',
                  color: run.error ? 'var(--red)' : 'var(--acc)',
                  letterSpacing: '0.06em',
                }}>
                  {run.error ? '✗ ERROR' : `✓ ${run.teams_proposed} TEAMS`}
                </span>
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '9px',
                color: 'var(--text-3)', letterSpacing: '0.04em',
              }}>
                {run.candidates_found} CANDIDATES · {run.run_duration_ms}ms · {new Date(run.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
          {activity.length === 0 && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
              NO RUNS YET
            </p>
          )}
          <Link href="/admin/runs" style={{
            display: 'block', textAlign: 'center', marginTop: '12px',
            fontFamily: 'var(--font-mono)', fontSize: '9px',
            color: 'var(--text-3)', letterSpacing: '0.1em',
            textDecoration: 'none', padding: '8px',
            border: '1px solid var(--line)',
          }}>VIEW ALL RUNS →</Link>
        </div>
      </div>
    </div>
  )
}
