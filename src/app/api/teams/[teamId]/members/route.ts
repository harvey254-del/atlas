import { NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { handleApiError, UnauthorizedError, ok } from '@/lib/utils/errors'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) throw new UnauthorizedError()

    const { teamId } = await params

    const { data: members } = await supabaseAdmin
      .from('team_members')
      .select('user_id, role_description, user_profiles(name)')
      .eq('team_id', teamId)

    const formatted = (members || []).map((m: any) => ({
      user_id: m.user_id,
      name: m.user_profiles?.name || 'Unknown',
      role_description: m.role_description,
    }))

    return ok(formatted)
  } catch (error) {
    return handleApiError(error)
  }
}
