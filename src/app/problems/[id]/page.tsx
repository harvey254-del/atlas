import { notFound } from 'next/navigation'
import Link from 'next/link'
import { supabaseAdmin } from '@/lib/supabase/client'
import { SubProblem, ProblemDomain } from '@/types'

export const dynamic = 'force-dynamic'

async function getProblem(id: string) {
  const { data: problem, error } = await supabaseAdmin
    .from('problems').select('*').eq('id', id).single()
  if (error || !problem) return null
  const { data: subProblems } = await supabaseAdmin
    .from('sub_problems').select('*').eq('problem_id', id).order('created_at')
  return { ...problem, decomposition: subProblems || [] }
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  open:        { label: 'OPEN',        color: 'var(--acc)' },
  matching:    { label: 'MATCHING',    color: 'var(--amber)' },
  filled:      { label: 'FILLED',      color: 'var(--blue)' },
  in_progress: { label: 'IN PROGRESS', color: 'var(--blue)' },
  complete:    { label: 'COMPLETE',    color: 'var(--text-3)' },
}

function DepthBar({ depth }: { depth: 'surface' | 'working' | 'expert' }) {
  const levels = { surface: 1, working: 2, expert: 3 }
  const n = levels[depth]
  return (
    <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{
          width: '14px', height: '3px',
          background: i <= n ? 'var(--acc)' : 'var(--line-bright)',
        }} />
      ))}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginLeft: '6px', letterSpacing: '0.06em' }}>
        {depth.toUpperCase()}
      </span>
    </div>
  )
}

function SubProblemNode({ sp, index }: { sp: SubProblem; index: number }) {
  const status = STATUS_CONFIG[sp.status] || STATUS_CONFIG.open
  const criticals = sp.required_skills.filter(s => s.is_critical)
  const others    = sp.required_skills.filter(s => !s.is_critical)

  return (
    <div style={{ border: '1px solid var(--line)', marginBottom: '8px' }}>
      {/* Node header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 16px', background: 'var(--bg-2)',
        borderBottom: '1px solid var(--line)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.1em' }}>
            NODE {String(index + 1).padStart(2, '0')}
          </span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 500, color: 'var(--text)' }}>
            {sp.title}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em', color: status.color }}>
            ● {status.label}
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.06em' }}>
            ~{sp.estimated_weeks}W
          </span>
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* Description */}
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.65, marginBottom: '16px' }}>
          {sp.description}
        </p>

        {/* Required skills */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.12em', marginBottom: '8px' }}>
            // REQUIRED SKILLS
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {criticals.map((skill, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: '12px',
                padding: '10px 12px',
                background: 'var(--bg-3)',
                borderLeft: '2px solid var(--amber)',
              }}>
                <div style={{ flexShrink: 0, paddingTop: '2px' }}>
                  <DepthBar depth={skill.depth} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--amber)', letterSpacing: '0.03em' }}>
                      {skill.name}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '8px', color: 'var(--amber)', letterSpacing: '0.1em', padding: '1px 6px', border: '1px solid var(--amber)', opacity: 0.7 }}>
                      CRITICAL
                    </span>
                  </div>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', lineHeight: 1.5 }}>
                    {skill.description}
                  </p>
                </div>
              </div>
            ))}
            {others.map((skill, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: '12px',
                padding: '10px 12px',
                background: 'var(--bg-1)',
                borderLeft: '2px solid var(--line-bright)',
              }}>
                <div style={{ flexShrink: 0, paddingTop: '2px' }}>
                  <DepthBar depth={skill.depth} />
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text)', marginBottom: '3px', letterSpacing: '0.03em' }}>
                    {skill.name}
                  </div>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-3)', lineHeight: 1.5 }}>
                    {skill.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Success criteria */}
        <div style={{ padding: '10px 12px', background: 'var(--acc-bg)', borderLeft: '2px solid var(--acc)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '5px' }}>
            // SUCCESS CRITERIA
          </div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.6 }}>
            {sp.success_criteria}
          </p>
        </div>

        {/* Geo constraints */}
        {sp.geographic_constraints?.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
            {sp.geographic_constraints.map((g, i) => (
              <span key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.08em', padding: '3px 8px', border: '1px solid var(--line)' }}>
                ⌖ {g}
              </span>
            ))}
          </div>
        )}

        {/* Deps */}
        {sp.depends_on_ids?.length > 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginTop: '10px', letterSpacing: '0.06em' }}>
            DEPENDS ON {sp.depends_on_ids.length} UPSTREAM NODE{sp.depends_on_ids.length > 1 ? 'S' : ''}
          </div>
        )}
      </div>
    </div>
  )
}

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const problem = await getProblem(id)
  if (!problem) notFound()

  const openNodes = problem.decomposition.filter((s: SubProblem) => s.status === 'open').length

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--line)', padding: '0 32px', height: '52px', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg)' }}>
        <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
        <span style={{ color: 'var(--line-bright)', fontFamily: 'var(--font-mono)' }}>/</span>
        <Link href="/problems" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.08em', textDecoration: 'none' }}>PROBLEMS</Link>
        <span style={{ color: 'var(--line-bright)', fontFamily: 'var(--font-mono)' }}>/</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.06em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
          {problem.title.toUpperCase()}
        </span>
      </nav>

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '48px 32px' }}>
        {/* Problem header */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <span className={`tag-${problem.domain}`} style={{
              fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.12em',
              padding: '3px 10px', border: '1px solid',
            }}>{(problem.domain as string).toUpperCase()}</span>
            {openNodes > 0 && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.1em' }}>
                ● {openNodes} OPEN ROLE{openNodes !== 1 ? 'S' : ''}
              </span>
            )}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, color: 'var(--text)', lineHeight: 1.1, marginBottom: '16px', letterSpacing: '-0.01em' }}>
            {problem.title}
          </h1>

          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 300, color: 'var(--text-2)', maxWidth: '680px', lineHeight: 1.7, marginBottom: '24px' }}>
            {problem.description}
          </p>

          {/* Meta grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', border: '1px solid var(--line)' }}>
            {[
              { label: 'POSTED BY',  value: problem.posted_by_org },
              { label: 'GEOGRAPHY',  value: problem.geographic_focus?.join(', ') || 'GLOBAL' },
              { label: 'SEVERITY',   value: String(problem.severity_score) },
              { label: 'NEGLECT',    value: String(problem.neglect_score) },
            ].map((m, i) => (
              <div key={m.label} style={{ padding: '16px', borderRight: i < 3 ? '1px solid var(--line)' : 'none' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.12em', marginBottom: '6px' }}>{m.label}</div>
                <div style={{ fontFamily: i >= 2 ? 'var(--font-display)' : 'var(--font-body)', fontSize: i >= 2 ? '28px' : '13px', fontWeight: i >= 2 ? 800 : 400, color: i === 2 ? 'var(--red)' : i === 3 ? 'var(--acc)' : 'var(--text)' }}>{m.value}</div>
              </div>
            ))}
          </div>

          {problem.resources_available && (
            <div style={{ marginTop: '12px', padding: '12px 16px', background: 'var(--bg-1)', borderLeft: '2px solid var(--line-bright)' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', letterSpacing: '0.1em' }}>RESOURCES AVAILABLE // </span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)' }}>{problem.resources_available}</span>
            </div>
          )}
        </div>

        {/* Sub-problem graph */}
        {problem.status === 'decomposing' ? (
          <div style={{ padding: '48px 0', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--acc)', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '8px', height: '8px', background: 'var(--acc)', animation: 'blink 1s step-end infinite' }} />
            DECOMPOSITION IN PROGRESS...
          </div>
        ) : problem.decomposition.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-3)', letterSpacing: '0.08em', padding: '40px 0' }}>
            NO NODES YET
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em' }}>
                // SUB-PROBLEM DEPENDENCY GRAPH
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', letterSpacing: '0.06em' }}>
                {problem.decomposition.length} NODES · ~{problem.estimated_weeks}W TOTAL
              </div>
            </div>
            {problem.decomposition.map((sp: SubProblem, i: number) => (
              <SubProblemNode key={sp.id} sp={sp} index={i} />
            ))}
          </>
        )}

        {/* CTA */}
        {openNodes > 0 && (
          <div style={{ marginTop: '40px', padding: '32px', border: '1px solid var(--line)', background: 'var(--bg-1)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '12px' }}>// MATCH CHECK</div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: 'var(--text)', marginBottom: '8px', letterSpacing: '-0.01em' }}>
              YOUR SKILLS MIGHT BE WHAT THIS NEEDS.
            </h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 300, color: 'var(--text-2)', marginBottom: '20px', maxWidth: '480px', lineHeight: 1.6 }}>
              The match engine will tell you specifically which node needs your expertise — not a generic invitation.
            </p>
            <Link href="/sign-up" style={{
              fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: '0.1em',
              color: 'var(--text-inv)', background: 'var(--acc)',
              padding: '12px 28px', textDecoration: 'none', display: 'inline-block',
            }}>
              JOIN ATLAS TO GET MATCHED →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
