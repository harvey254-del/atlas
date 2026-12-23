'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import { ProblemDomain } from '@/types'

const DOMAINS: { value: ProblemDomain; label: string }[] = [
  { value: 'health',          label: 'HEALTH' },
  { value: 'climate',         label: 'CLIMATE' },
  { value: 'water',           label: 'WATER' },
  { value: 'food',            label: 'FOOD' },
  { value: 'education',       label: 'EDUCATION' },
  { value: 'energy',          label: 'ENERGY' },
  { value: 'infrastructure',  label: 'INFRASTRUCTURE' },
  { value: 'biodiversity',    label: 'BIODIVERSITY' },
  { value: 'poverty',         label: 'POVERTY' },
  { value: 'governance',      label: 'GOVERNANCE' },
]

const INPUT = {
  fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: '0.04em',
  background: 'var(--bg-1)', border: '1px solid var(--line-bright)',
  color: 'var(--text)', padding: '10px 14px', width: '100%', outline: 'none',
}
const LABEL = {
  display: 'block' as const, fontFamily: 'var(--font-mono)', fontSize: '10px',
  letterSpacing: '0.1em', color: 'var(--text-3)', marginBottom: '6px',
}
const HINT = {
  fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300 as const,
  color: 'var(--text-3)', marginBottom: '8px', lineHeight: 1.5,
}

export default function NewProblemPage() {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', domain: '' as ProblemDomain | '',
    geographic_focus: '', posted_by_org: '',
    resources_available: '', severity_score: 70, neglect_score: 60,
  })

  const update = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.domain)               { toast.error('SELECT A DOMAIN'); return }
    if (form.description.length < 100) { toast.error('DESCRIPTION TOO SHORT — MIN 100 CHARS'); return }
    setSubmitting(true)
    try {
      const res = await fetch('/api/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          geographic_focus: form.geographic_focus.split(',').map(s => s.trim()).filter(Boolean),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'FAILED')
      toast.success('PROBLEM SUBMITTED — DECOMPOSITION RUNNING')
      router.push(`/problems/${data.data.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ERROR')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg)' }}>
        <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
        <span style={{ color: 'var(--line-bright)', fontFamily: 'var(--font-mono)' }}>/</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>POST PROBLEM</span>
      </nav>

      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// PROBLEM INTAKE</div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em', marginBottom: '8px' }}>POST A PROBLEM.</h1>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '40px', maxWidth: '480px', lineHeight: 1.65 }}>
          The more specific you are, the better the decomposition and the stronger the matches. Vague problems attract vague contributors.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={LABEL}>ORGANIZATION</label>
            <input style={INPUT as any} value={form.posted_by_org} onChange={e => update('posted_by_org', e.target.value)} placeholder="Your org, institution, or 'Independent'" />
          </div>

          <div>
            <label style={LABEL}>PROBLEM TITLE</label>
            <p style={HINT}>Specific and descriptive. This is what contributors see first.</p>
            <input style={INPUT as any} value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Reduce post-surgical infection rates at district hospitals in rural Rajasthan" />
          </div>

          <div>
            <label style={LABEL}>DOMAIN</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
              {DOMAINS.map(d => (
                <button key={d.value} onClick={() => update('domain', d.value)} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
                  padding: '9px 4px', border: '1px solid', textAlign: 'center',
                  borderColor: form.domain === d.value ? 'var(--acc)' : 'var(--line)',
                  background: form.domain === d.value ? 'var(--acc-bg2)' : 'transparent',
                  color: form.domain === d.value ? 'var(--acc)' : 'var(--text-3)',
                  cursor: 'pointer',
                }}>{d.label}</button>
              ))}
            </div>
          </div>

          <div>
            <label style={LABEL}>FULL DESCRIPTION</label>
            <p style={HINT}>Include: what the problem is, why current approaches fail, what success looks like, what resources exist. Min 100 chars.</p>
            <textarea rows={8} style={{ ...INPUT, resize: 'vertical' as const, lineHeight: 1.65, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300 } as any}
              value={form.description} onChange={e => update('description', e.target.value)}
              placeholder="e.g. District hospitals in Rajasthan see 40%+ post-surgical infection rates. Available antibiotics are increasingly ineffective due to resistance patterns we have not systematically mapped. Current WHO protocols don't account for local drug availability..." />
            <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '9px', marginTop: '4px', color: form.description.length < 100 ? 'var(--red)' : 'var(--text-3)', letterSpacing: '0.06em' }}>
              {form.description.length} / 100 MIN
            </div>
          </div>

          <div>
            <label style={LABEL}>GEOGRAPHIC FOCUS</label>
            <p style={HINT}>Comma-separated. Be specific — affects who gets matched.</p>
            <input style={INPUT as any} value={form.geographic_focus} onChange={e => update('geographic_focus', e.target.value)} placeholder="e.g. Rajasthan, India   or   Sub-Saharan Africa   or   Global" />
          </div>

          <div>
            <label style={LABEL}>RESOURCES AVAILABLE (OPTIONAL)</label>
            <p style={HINT}>What can you provide the team? Data, funding, access, introductions?</p>
            <textarea rows={3} style={{ ...INPUT, resize: 'vertical' as const, lineHeight: 1.6, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300 } as any}
              value={form.resources_available} onChange={e => update('resources_available', e.target.value)}
              placeholder="e.g. Access to 5 district hospital databases, $15k research stipend, introductions to district CMOs" />
          </div>

          {/* Scores */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', border: '1px solid var(--line)', padding: '20px' }}>
            {[
              { key: 'severity_score', label: 'SEVERITY SCORE', hint: 'How severe globally? (0–100)', val: form.severity_score, color: 'var(--red)' },
              { key: 'neglect_score',  label: 'NEGLECT SCORE',  hint: 'How under-resourced vs severity? (0–100)', val: form.neglect_score, color: 'var(--acc)' },
            ].map(s => (
              <div key={s.key}>
                <label style={LABEL}>{s.label}</label>
                <p style={HINT}>{s.hint}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <input type="range" min={0} max={100} value={s.val}
                    onChange={e => update(s.key, parseInt(e.target.value))}
                    style={{ flex: 1, accentColor: s.color }} />
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: s.color, minWidth: '44px' }}>{s.val}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: '14px 16px', background: 'var(--acc-bg)', borderLeft: '2px solid var(--acc)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '4px' }}>// WHAT HAPPENS NEXT</div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.6 }}>
              Claude will decompose your problem into 3–7 specific sub-challenges, each with required skill profiles and verifiable success criteria. The match engine then starts finding candidates. This takes 2–5 minutes.
            </p>
          </div>

          <button onClick={handleSubmit} disabled={submitting || !form.title || !form.domain || !form.posted_by_org}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: '0.1em',
              color: 'var(--text-inv)', background: 'var(--acc)',
              padding: '16px 32px', border: 'none', cursor: 'pointer',
              opacity: (submitting || !form.title || !form.domain || !form.posted_by_org) ? 0.4 : 1,
            }}>
            {submitting ? 'SUBMITTING...' : 'SUBMIT FOR DECOMPOSITION →'}
          </button>
        </div>
      </div>
    </div>
  )
}
