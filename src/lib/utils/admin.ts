// src/lib/utils/admin.ts
// Utility to verify admin access in server components and API routes

import { auth } from '@clerk/nextjs/server'
import { getProfileByClerkId } from '@/lib/db/queries'
import { UnauthorizedError, ForbiddenError } from '@/lib/utils/errors'

export async function requireAdmin() {
  const { userId } = await auth()
  if (!userId) throw new UnauthorizedError()

  const profile = await getProfileByClerkId(userId)
  if (!profile) throw new UnauthorizedError()
  if (profile.role !== 'admin') throw new ForbiddenError()

  return profile
}
