import { SignUp } from '@clerk/nextjs'
import Link from 'next/link'

export default function SignUpPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', top: '20px', left: '32px' }}>
        <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, letterSpacing: '0.18em', color: 'var(--text)', textDecoration: 'none' }}>ATLAS</Link>
      </div>
      <div style={{ marginBottom: '24px', textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--acc)', letterSpacing: '0.12em', marginBottom: '8px' }}>// JOIN THE NETWORK</div>
      </div>
      <SignUp />
    </div>
  )
}
