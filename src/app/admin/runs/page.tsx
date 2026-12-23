import { supabaseAdmin } from '@/lib/supabase/client'

export const dynamic = 'force-dynamic'

async function getRuns() {
  const { data } = await supabaseAdmin
    .from('match_runs')
    .select('*, problems(title, domain, status)')
    .order('created_at', { ascending: false })
    .limit(50)
  return data || []
}

export default async function AdminRunsPage() {
  const runs = await getRuns()

  const successful = runs.filter((r: any) => !r.error).length
  const failed     = runs.filter((r: any) => r.error).length
  const avgMs      = runs.length
    ? Math.round(runs.reduce((s: number, r: any) => s + (r.run_duration_ms || 0), 0) / runs.length)
    : 0

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// MATCH ENGINE AUDIT LOG</div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em', marginBottom: '24px' }}>MATCH RUNS</h1>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', border: '1px solid var(--line)', marginBottom: '24px' }}>
        {[
          { label: 'TOTAL RUNS',   value: runs.length,  color: 'var(--text)' },
          { label: 'SUCCESSFUL',   value: successful,   color: 'var(--acc)'  },
          { label: 'FAILED',       value: failed,       color: failed > 0 ? 'var(--red)' : 'var(--text-3)' },
          { label: 'AVG DURATION', value: `${avgMs}ms`, color: 'var(--text)' },
        ].map((s, i) => (
          <div key={s.label} style={{ padding: '20px', borderRight: i < 3 ? '1px solid var(--line)' : 'none' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: s.color, lineHeight: 1, marginBottom: '4px' }}>{s.value}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Run list */}
      <div style={{ border: '1px solid var(--line)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 100px 100px', padding: '8px 16px', background: 'var(--bg-2)', borderBottom: '1px solid var(--line)' }}>
          {['PROBLEM', 'CANDIDATES', 'TEAMS', 'DURATION', 'TRIGGERED', 'STATUS'].map(h => (
            <div key={h} style={{ fontFamily: 'var(--font-mono)', fontSize: '8px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{h}</div>
          ))}
        </div>

        {runs.length === 0 ? (
          <div style={{ padding: '32px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', textAlign: 'center', letterSpacing: '0.08em' }}>NO RUNS YET</div>
        ) : runs.map((run: any, i: number) => (
          <div key={run.id} style={{
            display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 100px 100px',
            padding: '12px 16px',
            borderBottom: i < runs.length - 1 ? '1px solid var(--line)' : 'none',
          }}>
            <div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 400, color: 'var(--text)', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {run.problems?.title || 'Unknown'}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.04em' }}>
                {new Date(run.created_at).toLocaleString()}
              </div>
              {run.error && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--red)', marginTop: '3px', letterSpacing: '0.04em' }}>
                  {run.error.slice(0, 80)}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text)' }}>{run.candidates_found}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: run.teams_proposed > 0 ? 'var(--acc)' : 'var(--text-3)' }}>{run.teams_proposed}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)' }}>{run.run_duration_ms ? `${run.run_duration_ms}ms` : '—'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.04em' }}>{run.triggered_by.toUpperCase()}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.08em', color: run.error ? 'var(--red)' : 'var(--acc)' }}>
                {run.error ? '✗ FAILED' : '✓ OK'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
