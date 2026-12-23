import { supabaseAdmin } from '@/lib/supabase/client'

export const dynamic = 'force-dynamic'

async function getUsers() {
  const { data } = await supabaseAdmin
    .from('user_profiles')
    .select(`
      id, name, email, organization, location, role,
      behavioral_score, response_rate, completion_rate,
      availability_hours_week, skill_domains, embedding_id,
      onboarding_complete, created_at,
      verified_outputs(id)
    `)
    .order('created_at', { ascending: false })
    .limit(100)
  return data || []
}

export default async function AdminUsersPage() {
  const users = await getUsers()

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// USER MANAGEMENT</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>USERS</h1>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>{users.length} TOTAL</span>
      </div>

      <div style={{ border: '1px solid var(--line)' }}>
        {/* Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 80px 80px 80px 80px 80px 80px', padding: '8px 16px', background: 'var(--bg-2)', borderBottom: '1px solid var(--line)' }}>
          {['USER', 'BEHAVIOR', 'RESPONSE', 'COMPLETE', 'AVAIL', 'EMBED', 'OUTPUTS'].map(h => (
            <div key={h} style={{ fontFamily: 'var(--font-mono)', fontSize: '8px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{h}</div>
          ))}
        </div>

        {users.length === 0 ? (
          <div style={{ padding: '32px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', textAlign: 'center', letterSpacing: '0.08em' }}>NO USERS YET</div>
        ) : users.map((u: any, i: number) => (
          <div key={u.id} style={{
            display: 'grid', gridTemplateColumns: '1.5fr 80px 80px 80px 80px 80px 80px',
            padding: '12px 16px',
            borderBottom: i < users.length - 1 ? '1px solid var(--line)' : 'none',
          }}>
            <div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 400, color: 'var(--text)', marginBottom: '2px' }}>{u.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.04em' }}>
                {u.organization || u.email}
                {u.location && ` · ${u.location}`}
              </div>
              {u.skill_domains?.length > 0 && (
                <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                  {u.skill_domains.slice(0, 3).map((d: string) => (
                    <span key={d} style={{ fontFamily: 'var(--font-mono)', fontSize: '8px', color: 'var(--text-3)', padding: '1px 6px', border: '1px solid var(--line)', letterSpacing: '0.06em' }}>{d.toUpperCase()}</span>
                  ))}
                </div>
              )}
            </div>
            {/* Score columns */}
            {[
              { v: u.behavioral_score, warn: u.behavioral_score < 0.4 },
              { v: u.response_rate,    warn: u.response_rate < 0.5 },
              { v: u.completion_rate,  warn: u.completion_rate < 0.5 },
            ].map((col, j) => (
              <div key={j} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <span style={{
                  fontFamily: 'var(--font-display)', fontSize: '18px',
                  fontWeight: 800,
                  color: col.warn ? 'var(--red)' : 'var(--text)',
                }}>{Math.round(col.v * 100)}%</span>
              </div>
            ))}
            {/* Availability */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text)' }}>{u.availability_hours_week}H</span>
            </div>
            {/* Embedded */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.06em', color: u.embedding_id ? 'var(--acc)' : 'var(--amber)' }}>
                {u.embedding_id ? '● YES' : '◌ NO'}
              </span>
            </div>
            {/* Verified outputs */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text)' }}>{u.verified_outputs?.length || 0}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
