import { NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { inngest } from '@/lib/inngest/jobs'
import { getProfileByClerkId, submitPeerRating } from '@/lib/db/queries'
import { handleApiError, UnauthorizedError, ForbiddenError, ok } from '@/lib/utils/errors'
import { INNGEST_EVENTS } from '@/constants'

export const dynamic = 'force-dynamic'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) throw new UnauthorizedError()

    const { teamId } = await params
    const profile = await getProfileByClerkId(userId)
    if (!profile) throw new ForbiddenError()

    const { data: membership } = await supabaseAdmin
      .from('team_members')
      .select('user_id')
      .eq('team_id', teamId)
      .eq('user_id', profile.id)
      .single()

    if (!membership) throw new ForbiddenError()

    const body = await req.json()
    const { ratings } = body
    const ratedUserIds: string[] = []

    for (const [ratedUserId, rating] of Object.entries(ratings as Record<string, any>)) {
      if (ratedUserId === profile.id) continue
      await submitPeerRating({
        team_id: teamId,
        rated_user_id: ratedUserId,
        rated_by_user_id: profile.id,
        expertise_matched_claim: rating.expertise_matched_claim,
        unique_contribution: rating.unique_contribution,
        reliability: rating.reliability,
        notes: rating.notes || undefined,
      })
      ratedUserIds.push(ratedUserId)
    }

    await Promise.all(
      ratedUserIds.map(ratedUserId =>
        inngest.send({ name: INNGEST_EVENTS.RATINGS_SUBMITTED, data: { userId: ratedUserId } })
      )
    )

    return ok({ rated: ratedUserIds.length })
  } catch (error) {
    return handleApiError(error)
  }
}
