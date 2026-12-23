import { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/utils/admin'
import { handleApiError, ok, NotFoundError } from '@/lib/utils/errors'
import { supabaseAdmin } from '@/lib/supabase/client'
import { inngest } from '@/lib/inngest/jobs'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await params
    const { data, error } = await supabaseAdmin.from('problems').update({ status: 'draft' }).eq('id', id).select().single()
    if (error || !data) throw new NotFoundError('Problem')
    await inngest.send({ name: 'atlas/problem.submitted', data: { problemId: id } })
    return ok({ approved: true })
  } catch (error) { return handleApiError(error) }
}
