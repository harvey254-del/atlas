'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'

const TIMEZONES = [
  'UTC','US/Eastern','US/Central','US/Mountain','US/Pacific',
  'Europe/London','Europe/Paris','Europe/Berlin','Asia/Kolkata',
  'Asia/Tokyo','Asia/Singapore','Asia/Shanghai','Africa/Lagos',
  'Africa/Nairobi','America/Sao_Paulo','Australia/Sydney',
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

export default function ProfileEditPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [form, setForm] = useState({
    name: '', timezone: 'UTC', location: '', organization: '',
    skills_description: '', availability_hours_week: 5,
  })

  useEffect(() => {
    fetch('/api/profile')
      .then(r => r.json())
      .then(({ data }) => {
        if (data) {
          setForm({
            name: data.name || '',
            timezone: data.timezone || 'UTC',
            location: data.location || '',
            organization: data.organization || '',
            skills_description: data.skills_description || '',
            availability_hours_week: data.availability_hours_week || 5,
          })
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const update = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast.success('PROFILE UPDATED — RE-EMBEDDING IN PROGRESS')
      router.push('/dashboard')
    } catch {
      toast.error('FAILED TO SAVE')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', borderLeft: '1px solid var(--line-bright)', paddingLeft: '12px', letterSpacing: '0.06em' }}>EDIT PROFILE</span>
        </div>
        <Link href="/dashboard" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em', textDecoration: 'none' }}>← DASHBOARD</Link>
      </nav>

      <div style={{ maxWidth: '680px', margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// UPDATE OPERATOR PROFILE</div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em', marginBottom: '32px' }}>EDIT PROFILE</h1>

        {loading ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>LOADING...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={LABEL}>NAME</label>
              <input style={INPUT as any} value={form.name} onChange={e => update('name', e.target.value)} />
            </div>
            <div>
              <label style={LABEL}>ORGANIZATION</label>
              <input style={INPUT as any} value={form.organization} onChange={e => update('organization', e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <label style={LABEL}>LOCATION</label>
              <input style={INPUT as any} value={form.location} onChange={e => update('location', e.target.value)} placeholder="City, Country" />
            </div>
            <div>
              <label style={LABEL}>TIMEZONE</label>
              <select style={{ ...INPUT, cursor: 'pointer' } as any} value={form.timezone} onChange={e => update('timezone', e.target.value)}>
                {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
              </select>
            </div>
            <div>
              <label style={LABEL}>SKILLS DESCRIPTION</label>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', marginBottom: '8px', lineHeight: 1.5 }}>
                Updating this will trigger a re-embedding — your matches will improve.
              </p>
              <textarea rows={8}
                style={{ ...INPUT, resize: 'vertical' as const, lineHeight: 1.65, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300 } as any}
                value={form.skills_description}
                onChange={e => update('skills_description', e.target.value)}
              />
            </div>
            <div>
              <label style={LABEL}>AVAILABILITY (HOURS / WEEK)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <input type="range" min={1} max={40} value={form.availability_hours_week}
                  onChange={e => update('availability_hours_week', parseInt(e.target.value))}
                  style={{ flex: 1, accentColor: 'var(--acc)' }} />
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--acc)', minWidth: '54px' }}>
                  {form.availability_hours_week}H
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', paddingTop: '20px', borderTop: '1px solid var(--line)' }}>
              <button onClick={handleSave} disabled={saving} style={{
                fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                color: 'var(--inv)', background: 'var(--acc)',
                padding: '12px 32px', border: 'none', cursor: 'pointer',
                opacity: saving ? 0.6 : 1,
              }}>
                {saving ? 'SAVING...' : 'SAVE CHANGES →'}
              </button>
              <Link href="/dashboard" style={{
                fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                color: 'var(--text-3)', border: '1px solid var(--line)',
                padding: '12px 24px', textDecoration: 'none', display: 'inline-block',
              }}>
                CANCEL
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
