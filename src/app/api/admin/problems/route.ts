import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/utils/admin'
import { handleApiError, ok } from '@/lib/utils/errors'
import { supabaseAdmin } from '@/lib/supabase/client'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const limit  = Math.min(parseInt(searchParams.get('limit') || '50'), 100)

    let query = supabaseAdmin
      .from('problems')
      .select(`
        id, title, description, domain, status,
        severity_score, neglect_score, posted_by_org,
        geographic_focus, created_at,
        sub_problems(id)
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error } = await query
    if (error) throw new Error(error.message)

    return ok(data || [])
  } catch (error) {
    return handleApiError(error)
  }
}
