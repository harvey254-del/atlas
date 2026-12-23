'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

const TIMEZONES = [
  'UTC','US/Eastern','US/Central','US/Mountain','US/Pacific',
  'Europe/London','Europe/Paris','Europe/Berlin','Asia/Kolkata',
  'Asia/Tokyo','Asia/Singapore','Asia/Shanghai','Africa/Lagos',
  'Africa/Nairobi','America/Sao_Paulo','Australia/Sydney',
]
const LANGUAGES = [
  'English','Spanish','French','Arabic','Mandarin','Hindi',
  'Portuguese','Russian','Swahili','Bengali','Japanese','German',
]
const MOTIVATIONS = [
  'GLOBAL HEALTH','CLIMATE CHANGE','CLEAN WATER','FOOD SECURITY',
  'EDUCATION ACCESS','ECONOMIC EQUITY','BIODIVERSITY','CLEAN ENERGY',
  'GOVERNANCE REFORM','INFRASTRUCTURE','WOMEN\'S RIGHTS','CHILD WELFARE',
]
const QUESTIONS = [
  {
    id: 'q1',
    tag: '01',
    question: 'Describe the most complex problem you\'ve worked on in the last two years.',
    hint: 'Be specific — what was the problem, what did you actually do, what was the result?',
    placeholder: 'e.g. I designed a Phase II clinical trial protocol for a novel malaria vaccine candidate, managing statistical analysis plans and working with field teams in Ghana...',
  },
  {
    id: 'q2',
    tag: '02',
    question: 'What do you know cold — without needing to look anything up?',
    hint: 'Specific tasks, methods, tools you could execute right now without help.',
    placeholder: 'e.g. I can design and interpret antibiotic MIC tests, write Bayesian models in Stan, navigate WHO GLASS reporting requirements...',
  },
  {
    id: 'q3',
    tag: '03',
    question: 'What access, context, or resources do you have that most people in your field don\'t?',
    hint: 'Local knowledge, community trust, institutional access, rare datasets, field presence...',
    placeholder: 'e.g. Long-standing relationships with 3 district hospitals in Rajasthan, can facilitate introductions for research collaborations...',
  },
]

type Step = 'basics' | 'skills' | 'motivation' | 'review'
type FormData = {
  name: string; timezone: string; languages: string[]
  location: string; organization: string
  q1: string; q2: string; q3: string
  motivation_tags: string[]; availability_hours_week: number
}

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

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('basics')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<FormData>({
    name: '', timezone: 'UTC', languages: ['English'],
    location: '', organization: '',
    q1: '', q2: '', q3: '',
    motivation_tags: [], availability_hours_week: 5,
  })

  const update = (k: keyof FormData, v: unknown) => setForm(f => ({ ...f, [k]: v }))
  const toggleLang = (l: string) => update('languages',
    form.languages.includes(l) ? form.languages.filter(x => x !== l) : [...form.languages, l])
  const toggleMotiv = (t: string) => update('motivation_tags',
    form.motivation_tags.includes(t) ? form.motivation_tags.filter(x => x !== t) :
    form.motivation_tags.length < 5 ? [...form.motivation_tags, t] : form.motivation_tags)

  const buildSkills = () => [form.q1, form.q2, form.q3].filter(Boolean).join('\n\n')

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name, timezone: form.timezone, languages: form.languages,
          organization: form.organization || undefined, location: form.location || undefined,
          skills_description: buildSkills(),
          motivation_tags: form.motivation_tags,
          availability_hours_week: form.availability_hours_week,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create profile')
      toast.success('PROFILE CREATED — EMBEDDING IN PROGRESS')
      router.push('/dashboard')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ERROR')
    } finally {
      setSubmitting(false)
    }
  }

  const STEPS: Step[] = ['basics', 'skills', 'motivation', 'review']
  const idx = STEPS.indexOf(step)
  const progress = ((idx + 1) / STEPS.length) * 100

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Progress */}
      <div style={{ height: '2px', background: 'var(--line)', position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100 }}>
        <div style={{ height: '100%', width: `${progress}%`, background: 'var(--acc)', transition: 'width 0.4s ease' }} />
      </div>

      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)' }}>ATLAS</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.1em' }}>
          STEP {String(idx + 1).padStart(2,'0')} / {STEPS.length.toString().padStart(2,'0')}
        </span>
      </nav>

      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '48px 24px' }}>
        <div style={{ width: '100%', maxWidth: '560px' }}>

          {/* ── BASICS ─────────────────────────────────── */}
          {step === 'basics' && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// OPERATOR SETUP</div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px' }}>LET'S START WITH THE BASICS.</h1>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '32px', lineHeight: 1.6 }}>
                This takes 5 minutes. We use this to build your skills profile — not a résumé.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={LABEL}>YOUR NAME</label>
                  <input style={INPUT as any} value={form.name} onChange={e => update('name', e.target.value)} placeholder="Full name" />
                </div>
                <div>
                  <label style={LABEL}>ORGANIZATION (OPTIONAL)</label>
                  <input style={INPUT as any} value={form.organization} onChange={e => update('organization', e.target.value)} placeholder="University, company, NGO, or independent" />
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
                  <label style={LABEL}>LANGUAGES YOU WORK IN</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {LANGUAGES.map(l => (
                      <button key={l} onClick={() => toggleLang(l)} style={{
                        fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.06em',
                        padding: '5px 12px', border: '1px solid',
                        borderColor: form.languages.includes(l) ? 'var(--acc)' : 'var(--line)',
                        background: form.languages.includes(l) ? 'var(--acc-bg2)' : 'transparent',
                        color: form.languages.includes(l) ? 'var(--acc)' : 'var(--text-3)',
                        cursor: 'pointer',
                      }}>{l.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={LABEL}>HOURS AVAILABLE / WEEK</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <input type="range" min={1} max={40} value={form.availability_hours_week}
                      onChange={e => update('availability_hours_week', parseInt(e.target.value))} style={{ flex: 1, accentColor: 'var(--acc)' }} />
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--acc)', minWidth: '60px' }}>
                      {form.availability_hours_week}H
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── SKILLS ──────────────────────────────────── */}
          {step === 'skills' && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// SKILLS INTAKE</div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px' }}>TELL US WHAT YOU CAN ACTUALLY DO.</h1>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '32px', lineHeight: 1.6 }}>
                Don't describe your job title. These answers directly determine which problems you're matched to. The more specific, the better the match.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {QUESTIONS.map(q => (
                  <div key={q.id} style={{ borderLeft: '2px solid var(--line-bright)', paddingLeft: '16px' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '6px' }}>// {q.tag}</div>
                    <label style={{ ...LABEL, color: 'var(--text)', fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: 500, letterSpacing: 0 }}>{q.question}</label>
                    <p style={HINT}>{q.hint}</p>
                    <textarea rows={4}
                      style={{ ...INPUT, resize: 'vertical' as const, lineHeight: 1.6, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300 } as any}
                      value={form[q.id as 'q1'|'q2'|'q3']}
                      onChange={e => update(q.id as 'q1'|'q2'|'q3', e.target.value)}
                      placeholder={q.placeholder}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── MOTIVATION ──────────────────────────────── */}
          {step === 'motivation' && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// MISSION ALIGNMENT</div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px' }}>WHAT DO YOU CARE ABOUT?</h1>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '32px', lineHeight: 1.6 }}>
                Select up to 5 areas. This affects which problems get prioritized in your match queue.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                {MOTIVATIONS.map(t => (
                  <button key={t} onClick={() => toggleMotiv(t)} style={{
                    fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.08em',
                    padding: '8px 14px', border: '1px solid',
                    borderColor: form.motivation_tags.includes(t) ? 'var(--acc)' : 'var(--line)',
                    background: form.motivation_tags.includes(t) ? 'var(--acc-bg2)' : 'transparent',
                    color: form.motivation_tags.includes(t) ? 'var(--acc)' : 'var(--text-3)',
                    cursor: 'pointer',
                  }}>{t}</button>
                ))}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>
                {5 - form.motivation_tags.length} REMAINING
              </div>
            </div>
          )}

          {/* ── REVIEW ──────────────────────────────────── */}
          {step === 'review' && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// CONFIRM + DEPLOY</div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px' }}>READY.</h1>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '24px', lineHeight: 1.6 }}>
                Once you submit, we'll build your embedding in the background. You'll start appearing in match runs within a few minutes.
              </p>
              <div style={{ border: '1px solid var(--line)', marginBottom: '24px' }}>
                {[
                  { label: 'NAME',         value: form.name },
                  { label: 'LANGUAGES',    value: form.languages.join(', ') },
                  { label: 'TIMEZONE',     value: form.timezone },
                  { label: 'AVAILABILITY', value: `${form.availability_hours_week}H/WEEK` },
                  { label: 'MOTIVATIONS',  value: form.motivation_tags.join(', ') || 'NONE' },
                ].map((row, i, arr) => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: i < arr.length - 1 ? '1px solid var(--line)' : 'none' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.1em' }}>{row.label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text)', letterSpacing: '0.04em', textAlign: 'right', maxWidth: '60%' }}>{row.value}</span>
                  </div>
                ))}
              </div>
              {buildSkills() && (
                <div style={{ padding: '14px 16px', background: 'var(--bg-1)', border: '1px solid var(--line)', marginBottom: '24px' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '8px' }}>SKILLS DESCRIPTION</div>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' as const }}>
                    {buildSkills()}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Nav buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px', paddingTop: '24px', borderTop: '1px solid var(--line)' }}>
            {idx > 0 ? (
              <button onClick={() => setStep(STEPS[idx - 1])} style={{
                fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                color: 'var(--text-3)', border: '1px solid var(--line)', background: 'transparent',
                padding: '10px 24px', cursor: 'pointer',
              }}>← BACK</button>
            ) : <div />}

            {step !== 'review' ? (
              <button onClick={() => setStep(STEPS[idx + 1])}
                disabled={(step === 'basics' && !form.name) || (step === 'skills' && !form.q1 && !form.q2)}
                style={{
                  fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                  color: 'var(--text-inv)', background: 'var(--acc)',
                  padding: '10px 32px', border: 'none', cursor: 'pointer', opacity: 1,
                }}>
                CONTINUE →
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={submitting} style={{
                fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                color: 'var(--text-inv)', background: 'var(--acc)',
                padding: '10px 32px', border: 'none', cursor: 'pointer', opacity: submitting ? 0.6 : 1,
              }}>
                {submitting ? 'DEPLOYING...' : 'DEPLOY PROFILE →'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
