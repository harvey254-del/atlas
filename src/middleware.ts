import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/onboarding(.*)',
  '/profile(.*)',
  '/admin(.*)',
  '/teams(.*)',
  '/api/profile(.*)',
  '/api/matches(.*)',
  '/api/teams(.*)',
  '/api/admin(.*)',
])

const isCronRoute = createRouteMatcher(['/api/cron(.*)'])

export default clerkMiddleware(async (auth, req) => {
  // Cron routes bypass Clerk auth (use CRON_SECRET header instead)
  if (isCronRoute(req)) return

  if (isProtectedRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
