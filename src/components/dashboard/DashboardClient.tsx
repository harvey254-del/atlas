'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import Link from 'next/link'
import { useRealtimeMatches } from '@/hooks/useRealtime'

const DOMAIN_COLORS: Record<string, string> = {
  health: 'var(--red)', climate: 'var(--acc)', water: 'var(--blue)',
  food: 'var(--amber)', education: '#B04AF0', energy: '#F0D44A',
  infrastructure: 'var(--text-3)', biodiversity: '#4AF0A8',
  poverty: '#F08A4A', governance: '#4ACAF0',
}

type Profile = {
  id: string
  name: string
  behavioral_score: number
  response_rate: number
  completion_rate: number
  availability_hours_week: number
  embedding_id: string | null
  skill_domains: string[] | null
}

type Team = {
  id: string
  teams: {
    id: string
    status: string
    formed_at: string
    slack_channel_url: string | null
    problems: { title: string; domain: string }
  }
}

export default function DashboardClient({
  profile,
  initialTeams,
}: {
  profile: Profile
  initialTeams: Team[]
}) {
  const { matches, loading, respondToMatch } = useRealtimeMatches(profile.id)
  const [responding, setResponding] = useState<string | null>(null)

  const activeTeams = initialTeams.filter(t => t.teams?.status === 'active')
  const pending     = matches.filter((m: any) => m.status === 'invited')
  const embedded    = !!profile.embedding_id

  const handleRespond = async (
    subProblemId: string,
    status: 'accepted' | 'declined'
  ) => {
    setResponding(subProblemId)
    try {
      await respondToMatch(subProblemId, status)
      toast.success(status === 'accepted' ? 'MATCH ACCEPTED' : 'MATCH DECLINED')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'FAILED')
    } finally {
      setResponding(null)
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
      {/* ── Match queue ──────────────────────────────── */}
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>
          // MATCH QUEUE {pending.length > 0 && `(${pending.length} PENDING)`}
        </div>

        {loading ? (
          <div style={{ border: '1px solid var(--line)', padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>
            LOADING...
          </div>
        ) : matches.length === 0 ? (
          <div style={{ border: '1px solid var(--line)', padding: '32px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: '8px' }}>NO MATCHES YET</div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)' }}>
              {embedded
                ? 'You\'ll be notified when the engine finds a fit.'
                : 'Embedding in progress — matches will appear soon.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {matches.map((match: any) => {
              const domainColor = DOMAIN_COLORS[match.problems?.domain] || 'var(--text-3)'
              const isPending   = match.status === 'invited'
              const isActing    = responding === match.sub_problem_id

              return (
                <div key={match.id} style={{
                  border: `1px solid ${isPending ? 'var(--line-bright)' : 'var(--line)'}`,
                  background: isPending ? 'var(--bg-1)' : 'transparent',
                }}>
                  {/* Card header */}
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 14px', background: 'var(--bg-2)',
                    borderBottom: '1px solid var(--line)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: '9px',
                        letterSpacing: '0.1em', padding: '2px 8px',
                        border: `1px solid ${domainColor}`,
                        color: domainColor, opacity: 0.9,
                      }}>
                        {match.problems?.domain?.toUpperCase()}
                      </span>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: '9px',
                        letterSpacing: '0.08em',
                        color: isPending ? 'var(--amber)' : 'var(--text-3)',
                      }}>
                        {isPending ? '● AWAITING RESPONSE' : `● ${match.status.toUpperCase()}`}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{
                        fontFamily: 'var(--font-display)', fontSize: '20px',
                        fontWeight: 800, color: 'var(--acc)',
                      }}>{Math.round(match.match_score * 100)}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)' }}>%</span>
                    </div>
                  </div>

                  {/* Card body */}
                  <div style={{ padding: '12px 14px' }}>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 500, color: 'var(--text)', marginBottom: '4px' }}>
                      {match.sub_problems?.title}
                    </div>
                    {match.explanation && (
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', marginBottom: '8px', lineHeight: 1.55 }}>
                        {match.explanation}
                      </div>
                    )}
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.06em', marginBottom: isPending ? '10px' : '0' }}>
                      {match.problems?.title?.toUpperCase()} // {match.problems?.posted_by_org?.toUpperCase()}
                    </div>

                    {isPending && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          disabled={isActing}
                          onClick={() => handleRespond(match.sub_problem_id, 'accepted')}
                          style={{
                            fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                            background: 'var(--acc)', color: 'var(--inv)',
                            padding: '8px 20px', border: 'none', cursor: 'pointer',
                            opacity: isActing ? 0.5 : 1,
                          }}
                        >
                          {isActing ? '...' : 'ACCEPT'}
                        </button>
                        <button
                          disabled={isActing}
                          onClick={() => handleRespond(match.sub_problem_id, 'declined')}
                          style={{
                            fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em',
                            background: 'transparent', color: 'var(--text-3)',
                            padding: '8px 20px', border: '1px solid var(--line)', cursor: 'pointer',
                            opacity: isActing ? 0.5 : 1,
                          }}
                        >
                          DECLINE
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Right column ─────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Active teams */}
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// ACTIVE TEAMS</div>
          {activeTeams.length === 0 ? (
            <div style={{ border: '1px solid var(--line)', padding: '24px', textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em' }}>NO ACTIVE TEAMS</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeTeams.map((tm: any) => (
                <div key={tm.id} style={{ border: '1px solid var(--line)', padding: '14px' }}>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 500, color: 'var(--text)', marginBottom: '8px' }}>
                    {tm.teams?.problems?.title}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: tm.teams?.slack_channel_url ? '8px' : '0' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.06em' }}>
                      ACTIVE SINCE {new Date(tm.teams?.formed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()}
                    </span>
                    {tm.teams?.slack_channel_url && (
                      <a href={tm.teams.slack_channel_url} target="_blank" rel="noopener noreferrer"
                        style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.08em', color: 'var(--inv)', background: '#4A154B', padding: '4px 12px', textDecoration: 'none' }}>
                        SLACK →
                      </a>
                    )}
                  </div>
                  <Link href={`/teams/${tm.teams?.id}/rate`}
                    style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em', color: 'var(--text-3)', border: '1px solid var(--line)', padding: '6px', textAlign: 'center', textDecoration: 'none', marginTop: '8px' }}>
                    RATE TEAMMATES →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Profile signals */}
        <div style={{ border: '1px solid var(--line)', padding: '20px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '16px' }}>// PROFILE SIGNALS</div>
          {[
            { label: 'BEHAVIORAL',    value: profile.behavioral_score },
            { label: 'RESPONSE RATE', value: profile.response_rate },
            { label: 'COMPLETION',    value: profile.completion_rate },
          ].map(m => (
            <div key={m.label} style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.1em' }}>{m.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text)' }}>{Math.round(m.value * 100)}%</span>
              </div>
              <div style={{ height: '2px', background: 'var(--line)' }}>
                <div style={{ height: '100%', width: `${m.value * 100}%`, background: 'var(--acc)', transition: 'width 0.8s ease' }} />
              </div>
            </div>
          ))}
          <Link href="/profile/edit" style={{
            display: 'block', textAlign: 'center', marginTop: '12px',
            fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em',
            color: 'var(--text-3)', border: '1px solid var(--line)',
            padding: '8px', textDecoration: 'none',
          }}>
            EDIT PROFILE
          </Link>
        </div>

        {/* Embedding status */}
        {!embedded && (
          <div style={{ padding: '14px 16px', border: '1px solid var(--amber)', background: 'rgba(240,184,74,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--amber)', letterSpacing: '0.08em' }}>
              <div style={{ width: '6px', height: '6px', background: 'var(--amber)', animation: 'blink 1s step-end infinite' }} />
              BUILDING YOUR EMBEDDING...
            </div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', marginTop: '6px', lineHeight: 1.5 }}>
              Your skills are being vectorized. You'll start appearing in match runs within a few minutes.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
