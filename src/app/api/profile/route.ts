import { NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { inngest } from '@/lib/inngest/jobs'
import { getProfileByClerkId, createProfile, updateProfile } from '@/lib/db/queries'
import { CreateProfileSchema, UpdateProfileSchema } from '@/lib/utils/validation'
import { handleApiError, UnauthorizedError, NotFoundError, ValidationError, ConflictError, ok, created } from '@/lib/utils/errors'
import { INNGEST_EVENTS } from '@/constants'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { userId } = await auth()
    if (!userId) throw new UnauthorizedError()
    const profile = await getProfileByClerkId(userId)
    return ok(profile)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId, sessionClaims } = await auth()
    if (!userId) throw new UnauthorizedError()

    const existing = await getProfileByClerkId(userId)
    if (existing) throw new ConflictError('Profile already exists — use PATCH to update')

    const body = await req.json()
    const parsed = CreateProfileSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Validation failed', parsed.error.flatten())

    const profile = await createProfile({
      clerk_user_id: userId,
      email: (sessionClaims?.email as string) || '',
      ...parsed.data,
    })

    await inngest.send({ name: INNGEST_EVENTS.PROFILE_UPDATED, data: { userId: profile.id } })

    return created(profile)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) throw new UnauthorizedError()

    const existing = await getProfileByClerkId(userId)
    if (!existing) throw new NotFoundError('Profile')

    const body = await req.json()
    const parsed = UpdateProfileSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Validation failed', parsed.error.flatten())

    const profile = await updateProfile(existing.id, parsed.data)

    if (parsed.data.skills_description || parsed.data.motivation_tags) {
      await inngest.send({ name: INNGEST_EVENTS.PROFILE_UPDATED, data: { userId: existing.id } })
    }

    return ok(profile)
  } catch (error) {
    return handleApiError(error)
  }
}
