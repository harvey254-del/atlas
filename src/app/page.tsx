import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'

const LIVE_STATS = [
  { label: 'PROBLEMS ACTIVE',  value: '0', unit: '' },
  { label: 'CONTRIBUTORS',     value: '0', unit: '' },
  { label: 'TEAMS FORMING',    value: '0', unit: '' },
  { label: 'DOMAINS COVERED',  value: '10', unit: '' },
]

const DOMAINS = [
  'HEALTH', 'CLIMATE', 'WATER', 'FOOD',
  'EDUCATION', 'ENERGY', 'INFRASTRUCTURE',
  'BIODIVERSITY', 'POVERTY', 'GOVERNANCE',
]

export default async function HomePage() {
  const { userId } = await auth()

  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Nav ────────────────────────────────── */}
      <nav style={{
        borderBottom: '1px solid var(--line)',
        padding: '0 32px',
        height: '52px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Wordmark */}
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: '20px',
            fontWeight: 800,
            letterSpacing: '0.18em',
            color: 'var(--text)',
          }}>ATLAS</span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            color: 'var(--acc)',
            letterSpacing: '0.06em',
            borderLeft: '1px solid var(--line-bright)',
            paddingLeft: '12px',
          }}>COORD-SYS v1.0</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <Link href="/problems" style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--text-2)',
            letterSpacing: '0.06em',
            textDecoration: 'none',
          }}>PROBLEM ATLAS</Link>

          {userId ? (
            <Link href="/dashboard" style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--text-inv)',
              background: 'var(--acc)',
              padding: '6px 16px',
              letterSpacing: '0.08em',
              textDecoration: 'none',
            }}>ENTER →</Link>
          ) : (
            <Link href="/sign-in" style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--text-inv)',
              background: 'var(--acc)',
              padding: '6px 16px',
              letterSpacing: '0.08em',
              textDecoration: 'none',
            }}>SIGN IN →</Link>
          )}
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────── */}
      <section style={{
        flex: 1,
        padding: '80px 32px 64px',
        maxWidth: '1200px',
        margin: '0 auto',
        width: '100%',
      }}>
        {/* Coordinate tag */}
        <div className="fade-up" style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: 'var(--acc)',
          letterSpacing: '0.12em',
          marginBottom: '32px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
          <span style={{ color: 'var(--text-3)' }}>──</span>
          COORDINATION ENGINE FOR HUMANITY
          <span style={{ color: 'var(--text-3)' }}>──</span>
        </div>

        {/* Main headline */}
        <h1 className="fade-up-1" style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(42px, 6vw, 88px)',
          fontWeight: 800,
          lineHeight: 1.0,
          letterSpacing: '-0.01em',
          color: 'var(--text)',
          maxWidth: '820px',
          marginBottom: '40px',
        }}>
          THE WORLD'S<br />
          UNSOLVED<br />
          <span style={{ color: 'var(--acc)' }}>PROBLEMS</span><br />
          ROUTED TO<br />
          THE RIGHT<br />
          <span style={{ WebkitTextStroke: '1px var(--text)', color: 'transparent' }}>HUMANS.</span>
        </h1>

        {/* Sub */}
        <p className="fade-up-2" style={{
          fontFamily: 'var(--font-body)',
          fontSize: '15px',
          fontWeight: 300,
          color: 'var(--text-2)',
          maxWidth: '480px',
          lineHeight: 1.7,
          marginBottom: '48px',
          borderLeft: '1px solid var(--line-bright)',
          paddingLeft: '20px',
        }}>
          Atlas decomposes every major unsolved problem into precise, 
          matchable sub-challenges — then routes them to the exact 
          people with the skills, time, and motivation to fix them.
          Not charity. Not a job board. A coordination engine.
        </p>

        {/* CTAs */}
        <div className="fade-up-3" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '80px' }}>
          <Link href={userId ? '/dashboard' : '/sign-up'} style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            letterSpacing: '0.1em',
            color: 'var(--text-inv)',
            background: 'var(--acc)',
            padding: '14px 32px',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            JOIN AS CONTRIBUTOR <span style={{ fontSize: '16px' }}>→</span>
          </Link>
          <Link href="/problems" style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            letterSpacing: '0.1em',
            color: 'var(--text)',
            border: '1px solid var(--line-bright)',
            padding: '14px 32px',
            textDecoration: 'none',
          }}>
            BROWSE PROBLEMS
          </Link>
        </div>

        {/* Stat row */}
        <div className="fade-up-4" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '0',
          borderTop: '1px solid var(--line)',
          borderLeft: '1px solid var(--line)',
        }}>
          {LIVE_STATS.map((s, i) => (
            <div key={s.label} style={{
              borderRight: '1px solid var(--line)',
              borderBottom: '1px solid var(--line)',
              padding: '24px 20px',
            }}>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: '36px',
                fontWeight: 800,
                color: i === 3 ? 'var(--acc)' : 'var(--text)',
                lineHeight: 1,
                marginBottom: '6px',
              }}>{s.value}</div>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9px',
                letterSpacing: '0.12em',
                color: 'var(--text-3)',
              }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Domain strip ───────────────────────── */}
      <section style={{
        borderTop: '1px solid var(--line)',
        padding: '20px 32px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexWrap: 'wrap',
        background: 'var(--bg-1)',
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          color: 'var(--text-3)',
          letterSpacing: '0.1em',
          marginRight: '8px',
        }}>DOMAINS //</span>
        {DOMAINS.map(d => (
          <span key={d} style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            letterSpacing: '0.08em',
            color: 'var(--text-3)',
            padding: '4px 10px',
            border: '1px solid var(--line)',
          }}>{d}</span>
        ))}
      </section>

      {/* ── How it works ───────────────────────── */}
      <section style={{
        padding: '80px 32px',
        maxWidth: '1200px',
        margin: '0 auto',
        width: '100%',
      }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          color: 'var(--acc)',
          letterSpacing: '0.12em',
          marginBottom: '40px',
        }}>// SYSTEM OVERVIEW</div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '0',
          border: '1px solid var(--line)',
        }}>
          {[
            {
              n: '01',
              title: 'DECOMPOSE',
              body: 'Every problem posted gets broken by AI into 3–7 precise, independently-solvable sub-challenges. Each node has a required skill profile and a verifiable success criterion.',
            },
            {
              n: '02',
              title: 'EMBED + MATCH',
              body: 'Your skills are vectorized into a high-dimensional space alongside every sub-problem. The engine finds where your actual capability meets what the world needs.',
            },
            {
              n: '03',
              title: 'COORDINATE',
              body: 'You join a small, specifically assembled team. Every member owns a node. Skills are complementary, not redundant. You work on something real.',
            },
          ].map((step, i) => (
            <div key={step.n} style={{
              padding: '36px 28px',
              borderRight: i < 2 ? '1px solid var(--line)' : 'none',
            }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                color: 'var(--text-3)',
                letterSpacing: '0.1em',
                marginBottom: '20px',
              }}>{step.n} ──────</div>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: '22px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: 'var(--text)',
                marginBottom: '16px',
              }}>{step.title}</div>
              <div style={{
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                fontWeight: 300,
                color: 'var(--text-2)',
                lineHeight: 1.7,
              }}>{step.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ─────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--line)',
        padding: '20px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'var(--bg)',
      }}>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: '14px',
          fontWeight: 800,
          letterSpacing: '0.18em',
          color: 'var(--text-3)',
        }}>ATLAS</span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          color: 'var(--text-3)',
          letterSpacing: '0.06em',
        }}>HUMAN EXPERTISE → WHAT MATTERS</span>
      </footer>
    </main>
  )
}
