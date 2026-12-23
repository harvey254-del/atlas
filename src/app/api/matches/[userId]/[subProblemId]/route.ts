import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import {
  getProfileByClerkId, getMatchesForProblem,
  updateMatchStatus, activateTeam, addTeamMembers,
  markNotificationRead, updateProfile, updateProblemStatus,
} from '@/lib/db/queries'
import { MatchResponseSchema } from '@/lib/utils/validation'
import { handleApiError, UnauthorizedError, ForbiddenError, NotFoundError, ValidationError, ok } from '@/lib/utils/errors'

export const dynamic = 'force-dynamic'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string; subProblemId: string }> }
) {
  try {
    const { userId: clerkUserId } = await auth()
    if (!clerkUserId) throw new UnauthorizedError()

    const { userId, subProblemId } = await params

    const profile = await getProfileByClerkId(clerkUserId)
    if (!profile || profile.id !== userId) throw new ForbiddenError()

    const body = await req.json()
    const parsed = MatchResponseSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Validation failed')

    const match = await updateMatchStatus(userId, subProblemId, parsed.data.status)
    if (!match) throw new NotFoundError('Match')

    await markNotificationRead(userId, subProblemId)

    if (parsed.data.status === 'declined') {
      const allMatches = await getMatchesForProblem(match.problem_id)
      const responded = allMatches.filter((m: any) => m.status !== 'invited').length
      await updateProfile(userId, { response_rate: responded / allMatches.length })
    }

    if (parsed.data.status === 'accepted') {
      const allMatches = await getMatchesForProblem(match.problem_id)
      const allAccepted = allMatches.length > 0 &&
        allMatches.every((m: any) => m.status === 'accepted' || m.status === 'completed')

      if (allAccepted) {
        const team = await activateTeam(match.problem_id)
        if (team) {
          await addTeamMembers(team.id, allMatches.map((m: any) => m.user_id))
          await updateProblemStatus(match.problem_id, 'in_progress')
        }
      }
    }

    return ok(match)
  } catch (error) {
    return handleApiError(error)
  }
}
