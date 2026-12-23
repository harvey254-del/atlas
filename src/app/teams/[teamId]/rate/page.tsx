'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'

type TeamMember = {
  user_id: string
  name: string
  role_description: string
}

type RatingState = {
  expertise_matched_claim: number
  unique_contribution: number
  reliability: number
  notes: string
}

const DEFAULT_RATING: RatingState = {
  expertise_matched_claim: 0,
  unique_contribution: 0,
  reliability: 0,
  notes: '',
}

const RATING_LABELS = {
  expertise_matched_claim: {
    label: 'EXPERTISE MATCHED CLAIM',
    hint: 'Did their actual knowledge match what their profile implied?',
  },
  unique_contribution: {
    label: 'UNIQUE CONTRIBUTION',
    hint: 'Did they bring something the team genuinely needed?',
  },
  reliability: {
    label: 'RELIABILITY',
    hint: 'Did they show up, follow through, and do what they said they would?',
  },
}

function StarRating({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  const [hover, setHover] = useState(0)

  return (
    <div style={{ display: 'flex', gap: '6px' }}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          style={{
            width: '32px', height: '32px',
            background: n <= (hover || value) ? 'var(--acc)' : 'var(--bg-2)',
            border: `1px solid ${n <= (hover || value) ? 'var(--acc)' : 'var(--line)'}`,
            cursor: 'pointer',
            fontFamily: 'var(--font-display)',
            fontSize: '14px',
            fontWeight: 800,
            color: n <= (hover || value) ? 'var(--inv)' : 'var(--t3)',
            transition: 'all 0.1s',
          }}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

export default function RateTeamPage({
  params,
}: {
  params: { teamId: string }
}) {
  const router = useRouter()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [ratings, setRatings] = useState<Record<string, RatingState>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [currentIdx, setCurrentIdx] = useState(0)

  useEffect(() => {
    fetch(`/api/teams/${params.teamId}/members`)
      .then(r => r.json())
      .then(({ data }) => {
        setMembers(data || [])
        const initial: Record<string, RatingState> = {}
        ;(data || []).forEach((m: TeamMember) => {
          initial[m.user_id] = { ...DEFAULT_RATING }
        })
        setRatings(initial)
      })
      .finally(() => setLoading(false))
  }, [params.teamId])

  const updateRating = (userId: string, key: keyof RatingState, value: number | string) => {
    setRatings(r => ({
      ...r,
      [userId]: { ...r[userId], [key]: value },
    }))
  }

  const handleSubmit = async () => {
    // Validate all members rated
    const allRated = members.every(m => {
      const r = ratings[m.user_id]
      return r.expertise_matched_claim > 0 && r.unique_contribution > 0 && r.reliability > 0
    })

    if (!allRated) {
      toast.error('RATE ALL MEMBERS BEFORE SUBMITTING')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/teams/${params.teamId}/ratings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ratings }),
      })

      if (!res.ok) throw new Error('Failed to submit ratings')

      toast.success('RATINGS SUBMITTED — PROFILE SCORES UPDATED')
      router.push('/dashboard')
    } catch {
      toast.error('FAILED TO SUBMIT RATINGS')
    } finally {
      setSubmitting(false)
    }
  }

  const current = members[currentIdx]

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', borderLeft: '1px solid var(--lineb)', paddingLeft: '12px', letterSpacing: '0.06em' }}>RATE YOUR TEAM</span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>
          {currentIdx + 1} / {members.length}
        </span>
      </nav>

      {/* Progress */}
      <div style={{ height: '2px', background: 'var(--line)' }}>
        <div style={{ height: '100%', background: 'var(--acc)', width: `${members.length ? ((currentIdx + 1) / members.length) * 100 : 0}%`, transition: 'width 0.4s ease' }} />
      </div>

      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '48px 32px' }}>
        {loading ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>
            LOADING TEAM...
          </div>
        ) : members.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>
            NO TEAM MEMBERS FOUND
          </div>
        ) : current ? (
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>
              // SPRINT REVIEW
            </div>

            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, color: 'var(--text)', marginBottom: '4px', letterSpacing: '-0.01em' }}>
              {current.name.toUpperCase()}
            </h1>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.06em', marginBottom: '32px' }}>
              {current.role_description.toUpperCase()}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px' }}>
              {(Object.entries(RATING_LABELS) as [keyof typeof RATING_LABELS, { label: string; hint: string }][]).map(([key, config]) => (
                <div key={key} style={{ borderLeft: '2px solid var(--line-bright)', paddingLeft: '16px' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '4px' }}>
                    {config.label}
                  </div>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', marginBottom: '10px', lineHeight: 1.5 }}>
                    {config.hint}
                  </p>
                  <StarRating
                    value={ratings[current.user_id]?.[key] as number || 0}
                    onChange={v => updateRating(current.user_id, key, v)}
                  />
                </div>
              ))}

              <div style={{ borderLeft: '2px solid var(--line-bright)', paddingLeft: '16px' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '4px' }}>
                  NOTES (OPTIONAL)
                </div>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', marginBottom: '10px', lineHeight: 1.5 }}>
                  Anything specific about their contribution — positive or negative.
                </p>
                <textarea
                  rows={3}
                  value={ratings[current.user_id]?.notes || ''}
                  onChange={e => updateRating(current.user_id, 'notes', e.target.value)}
                  placeholder="Optional — be specific and honest"
                  style={{
                    width: '100%', background: 'var(--bg-1)',
                    border: '1px solid var(--line-bright)', color: 'var(--text)',
                    padding: '10px 14px', fontFamily: 'var(--font-body)',
                    fontSize: '13px', fontWeight: 300, lineHeight: 1.6,
                    resize: 'vertical' as const, outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '20px', borderTop: '1px solid var(--line)' }}>
              {currentIdx > 0 ? (
                <button onClick={() => setCurrentIdx(i => i - 1)} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                  color: 'var(--text-3)', border: '1px solid var(--line)', background: 'transparent',
                  padding: '10px 24px', cursor: 'pointer',
                }}>← BACK</button>
              ) : <div />}

              {currentIdx < members.length - 1 ? (
                <button onClick={() => setCurrentIdx(i => i + 1)} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                  color: 'var(--inv)', background: 'var(--acc)',
                  padding: '10px 32px', border: 'none', cursor: 'pointer',
                }}>NEXT →</button>
              ) : (
                <button onClick={handleSubmit} disabled={submitting} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                  color: 'var(--inv)', background: 'var(--acc)',
                  padding: '10px 32px', border: 'none', cursor: 'pointer',
                  opacity: submitting ? 0.6 : 1,
                }}>
                  {submitting ? 'SUBMITTING...' : 'SUBMIT RATINGS →'}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
