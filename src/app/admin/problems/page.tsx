'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'

type Problem = {
  id: string
  title: string
  description: string
  domain: string
  status: string
  severity_score: number
  neglect_score: number
  posted_by_org: string
  geographic_focus: string[]
  created_at: string
  sub_problems: { id: string }[]
}

const STATUS_COLORS: Record<string, string> = {
  draft:       'var(--amber)',
  decomposing: 'var(--blue)',
  active:      'var(--acc)',
  matching:    'var(--blue)',
  team_formed: 'var(--acc)',
  in_progress: 'var(--acc)',
  resolved:    'var(--text-3)',
}

const ALL_STATUSES = ['all', 'draft', 'active', 'matching', 'team_formed', 'in_progress', 'resolved']

export default function AdminProblemsPage() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading]   = useState(true)
  const [status, setStatus]     = useState('all')
  const [acting, setActing]     = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchProblems = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ limit: '50' })
    if (status !== 'all') params.set('status', status)
    const res = await fetch(`/api/admin/problems?${params}`)
    const { data } = await res.json()
    setProblems(data || [])
    setLoading(false)
  }, [status])

  useEffect(() => { fetchProblems() }, [fetchProblems])

  const approve = async (id: string) => {
    setActing(id)
    try {
      const res = await fetch(`/api/admin/problems/${id}/approve`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed')
      toast.success('PROBLEM APPROVED — DECOMPOSITION QUEUED')
      fetchProblems()
    } catch { toast.error('FAILED TO APPROVE') }
    finally { setActing(null) }
  }

  const reject = async (id: string) => {
    setActing(id)
    try {
      const res = await fetch(`/api/admin/problems/${id}/reject`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed')
      toast.success('PROBLEM REJECTED')
      fetchProblems()
    } catch { toast.error('FAILED TO REJECT') }
    finally { setActing(null) }
  }

  const triggerMatch = async (id: string) => {
    setActing(id)
    try {
      const res = await fetch(`/api/admin/problems/${id}/match`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed')
      toast.success('MATCH RUN TRIGGERED')
    } catch { toast.error('FAILED TO TRIGGER MATCH') }
    finally { setActing(null) }
  }

  const BTN = (props: {
    label: string
    onClick: () => void
    disabled?: boolean
    color?: string
  }) => (
    <button
      onClick={props.onClick}
      disabled={props.disabled}
      style={{
        fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
        padding: '5px 12px', border: `1px solid ${props.color || 'var(--line)'}`,
        background: 'transparent', color: props.color || 'var(--text-3)',
        cursor: 'pointer', opacity: props.disabled ? 0.4 : 1,
      }}
    >{props.label}</button>
  )

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// PROBLEM MANAGEMENT</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>PROBLEMS</h1>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>{problems.length} SHOWN</span>
      </div>

      {/* Status filter */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {ALL_STATUSES.map(s => (
          <button key={s} onClick={() => setStatus(s)} style={{
            fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
            padding: '5px 12px', border: '1px solid',
            borderColor: status === s ? 'var(--acc)' : 'var(--line)',
            background: status === s ? 'var(--accbg2)' : 'transparent',
            color: status === s ? 'var(--acc)' : 'var(--text-3)',
            cursor: 'pointer',
          }}>{s.toUpperCase().replace('_', ' ')}</button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', padding: '40px 0' }}>LOADING...</div>
      ) : (
        <div style={{ border: '1px solid var(--line)' }}>
          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 60px 120px 160px', padding: '8px 16px', background: 'var(--bg-2)', borderBottom: '1px solid var(--line)' }}>
            {['PROBLEM', 'SEV', 'NEGLECT', 'NODES', 'STATUS', 'ACTIONS'].map(h => (
              <div key={h} style={{ fontFamily: 'var(--font-mono)', fontSize: '8px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{h}</div>
            ))}
          </div>

          {problems.length === 0 ? (
            <div style={{ padding: '32px 16px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', textAlign: 'center' }}>
              NO PROBLEMS FOUND
            </div>
          ) : problems.map((p, i) => (
            <div key={p.id}>
              {/* Row */}
              <div
                style={{
                  display: 'grid', gridTemplateColumns: '1fr 80px 80px 60px 120px 160px',
                  padding: '12px 16px',
                  borderBottom: expanded === p.id || i < problems.length - 1 ? '1px solid var(--line)' : 'none',
                  cursor: 'pointer', background: expanded === p.id ? 'var(--bg-1)' : 'transparent',
                  transition: 'background 0.15s',
                }}
                onClick={() => setExpanded(expanded === p.id ? null : p.id)}
              >
                <div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 400, color: 'var(--text)', marginBottom: '2px' }}>{p.title}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.04em' }}>{p.posted_by_org} · {new Date(p.created_at).toLocaleDateString()}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, color: p.severity_score > 80 ? 'var(--red)' : 'var(--text)' }}>{p.severity_score}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, color: p.neglect_score > 80 ? 'var(--acc)' : 'var(--text)' }}>{p.neglect_score}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, color: 'var(--text)' }}>{p.sub_problems?.length || 0}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.08em', color: STATUS_COLORS[p.status] || 'var(--text-3)' }}>
                    ● {p.status.toUpperCase().replace('_', ' ')}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={e => e.stopPropagation()}>
                  {p.status === 'draft' && <>
                    <BTN label="APPROVE" onClick={() => approve(p.id)} disabled={acting === p.id} color="var(--acc)" />
                    <BTN label="REJECT"  onClick={() => reject(p.id)}  disabled={acting === p.id} color="var(--red)" />
                  </>}
                  {(p.status === 'active' || p.status === 'matching') && (
                    <BTN label="RUN MATCH" onClick={() => triggerMatch(p.id)} disabled={acting === p.id} color="var(--blue)" />
                  )}
                </div>
              </div>

              {/* Expanded description */}
              {expanded === p.id && (
                <div style={{ padding: '16px', background: 'var(--bg-1)', borderBottom: '1px solid var(--line)' }}>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.65, marginBottom: '10px' }}>{p.description}</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {p.geographic_focus?.map(g => (
                      <span key={g} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', padding: '3px 8px', border: '1px solid var(--line)', letterSpacing: '0.06em' }}>⌖ {g}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
