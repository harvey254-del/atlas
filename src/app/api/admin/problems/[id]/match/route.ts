import { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/utils/admin'
import { handleApiError, ok } from '@/lib/utils/errors'
import { inngest } from '@/lib/inngest/jobs'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await params
    await inngest.send({ name: 'atlas/problem.ready-for-matching', data: { problemId: id } })
    return ok({ triggered: true })
  } catch (error) { return handleApiError(error) }
}
