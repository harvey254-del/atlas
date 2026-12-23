'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ProblemDomain } from '@/types'

const DOMAINS: { value: ProblemDomain | 'all'; label: string }[] = [
  { value: 'all',            label: 'ALL' },
  { value: 'health',         label: 'HEALTH' },
  { value: 'climate',        label: 'CLIMATE' },
  { value: 'water',          label: 'WATER' },
  { value: 'food',           label: 'FOOD' },
  { value: 'education',      label: 'EDUCATION' },
  { value: 'energy',         label: 'ENERGY' },
  { value: 'infrastructure', label: 'INFRASTRUCTURE' },
  { value: 'biodiversity',   label: 'BIODIVERSITY' },
  { value: 'poverty',        label: 'POVERTY' },
  { value: 'governance',     label: 'GOVERNANCE' },
]

type ProblemRow = {
  id: string; title: string; description: string; domain: ProblemDomain
  severity_score: number; neglect_score: number; geographic_focus: string[]
  posted_by_org: string; status: string
  sub_problems: { id: string; status: string }[]
}

export default function ProblemsPage() {
  const [problems, setProblems] = useState<ProblemRow[]>([])
  const [loading, setLoading] = useState(true)
  const [domain, setDomain] = useState<ProblemDomain | 'all'>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ status: 'active', limit: '50' })
    if (domain !== 'all') params.set('domain', domain)
    fetch(`/api/problems?${params}`)
      .then(r => r.json())
      .then(({ data }) => setProblems(data || []))
      .finally(() => setLoading(false))
  }, [domain])

  const filtered = problems.filter(p =>
    !search ||
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', borderLeft: '1px solid var(--line-bright)', paddingLeft: '12px', letterSpacing: '0.06em' }}>PROBLEM ATLAS</span>
        </div>
        <Link href="/dashboard" style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-inv)', background: 'var(--acc)', padding: '6px 16px', letterSpacing: '0.08em', textDecoration: 'none' }}>DASHBOARD →</Link>
      </nav>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '48px 32px' }}>
        {/* Header */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// ACTIVE PROBLEM SET</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '48px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px' }}>PROBLEM ATLAS</h1>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', maxWidth: '480px' }}>
            Every problem below is AI-decomposed into precise, matchable sub-challenges with defined skill requirements and verifiable success criteria.
          </p>
        </div>

        {/* Filters */}
        <div style={{ marginBottom: '32px' }}>
          <input
            type="text"
            placeholder="SEARCH PROBLEMS..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: '0.06em',
              background: 'var(--bg-1)', border: '1px solid var(--line-bright)',
              color: 'var(--text)', padding: '10px 16px', width: '360px',
              outline: 'none', marginBottom: '16px', display: 'block',
            }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {DOMAINS.map(d => (
              <button key={d.value} onClick={() => setDomain(d.value as ProblemDomain | 'all')}
                style={{
                  fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.08em',
                  padding: '5px 12px', border: '1px solid',
                  borderColor: domain === d.value ? 'var(--acc)' : 'var(--line)',
                  background: domain === d.value ? 'var(--acc-bg2)' : 'transparent',
                  color: domain === d.value ? 'var(--acc)' : 'var(--text-3)',
                  cursor: 'pointer',
                }}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Problem list */}
        {loading ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', padding: '40px 0' }}>
            LOADING PROBLEM SET...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', padding: '40px 0' }}>
            NO PROBLEMS MATCH — TRY DIFFERENT FILTERS
          </div>
        ) : (
          <div style={{ border: '1px solid var(--line)' }}>
            {/* Table header */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 80px 80px 120px 100px',
              padding: '10px 20px', borderBottom: '1px solid var(--line)',
              background: 'var(--bg-1)',
            }}>
              {['PROBLEM', 'SEV', 'NEGLECT', 'GEOGRAPHY', 'NODES'].map(h => (
                <div key={h} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.12em' }}>{h}</div>
              ))}
            </div>

            {filtered.map((p, i) => {
              const openNodes = p.sub_problems?.filter(s => s.status === 'open').length || 0
              const totalNodes = p.sub_problems?.length || 0
              return (
                <Link key={p.id} href={`/problems/${p.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 80px 80px 120px 100px',
                    padding: '16px 20px',
                    borderBottom: i < filtered.length - 1 ? '1px solid var(--line)' : 'none',
                    background: 'transparent',
                    transition: 'background 0.15s',
                    cursor: 'pointer',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-1)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    {/* Title + domain */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                        <span className={`tag-${p.domain}`} style={{
                          fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
                          padding: '2px 8px', border: '1px solid',
                        }}>{p.domain.toUpperCase()}</span>
                        {openNodes > 0 && (
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.06em' }}>
                            {openNodes} OPEN
                          </span>
                        )}
                      </div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 400, color: 'var(--text)', marginBottom: '3px' }}>{p.title}</div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '400px' }}>{p.description}</div>
                    </div>
                    {/* Severity */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 700, color: p.severity_score > 80 ? 'var(--red)' : 'var(--text)' }}>{p.severity_score}</div>
                    </div>
                    {/* Neglect */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 700, color: p.neglect_score > 80 ? 'var(--acc)' : 'var(--text)' }}>{p.neglect_score}</div>
                    </div>
                    {/* Geo */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.04em' }}>{p.geographic_focus?.slice(0, 1).join('')}</div>
                    </div>
                    {/* Nodes */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 700, color: 'var(--text)' }}>{totalNodes}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.06em' }}>NODES</div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
