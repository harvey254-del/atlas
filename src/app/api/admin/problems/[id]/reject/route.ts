import { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/utils/admin'
import { handleApiError, ok, NotFoundError } from '@/lib/utils/errors'
import { supabaseAdmin } from '@/lib/supabase/client'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await params
    const { error } = await supabaseAdmin.from('problems').update({ status: 'resolved' }).eq('id', id)
    if (error) throw new NotFoundError('Problem')
    return ok({ rejected: true })
  } catch (error) { return handleApiError(error) }
}
