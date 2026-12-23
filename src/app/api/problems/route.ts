import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { inngest } from '@/lib/inngest/jobs'
import { getProblems, createProblem, getProfileByClerkId } from '@/lib/db/queries'
import { CreateProblemSchema } from '@/lib/utils/validation'
import { handleApiError, UnauthorizedError, NotFoundError, ValidationError, ok, created } from '@/lib/utils/errors'
import { PAGINATION } from '@/constants'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const result = await getProblems({
      status: searchParams.get('status') || 'active',
      domain: searchParams.get('domain') || undefined,
      limit: Math.min(parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT)), PAGINATION.MAX_LIMIT),
      offset: parseInt(searchParams.get('offset') || '0'),
    })
    return ok(result.data)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) throw new UnauthorizedError()

    const body = await req.json()
    const parsed = CreateProblemSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Validation failed', parsed.error.flatten())

    const profile = await getProfileByClerkId(userId)
    if (!profile) throw new NotFoundError('User profile')

    const problem = await createProblem({ ...parsed.data, posted_by_user_id: profile.id })

    await inngest.send({ name: 'atlas/problem.submitted', data: { problemId: problem.id } })

    return created(problem)
  } catch (error) {
    return handleApiError(error)
  }
}
