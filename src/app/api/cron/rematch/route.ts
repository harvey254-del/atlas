import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { inngest } from '@/lib/inngest/jobs'

export const dynamic = 'force-dynamic'

// Called by Vercel Cron — configured in vercel.json
// Runs weekly: re-runs matching for all active problems
// so new users who joined after a problem was posted get matched to it

export async function GET(req: NextRequest) {
  // Verify this is a legitimate cron call (Vercel sets this header)
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Fetch all problems that are active or matching
  // (team_formed problems already have a team, skip them)
  const { data: problems, error } = await supabaseAdmin
    .from('problems')
    .select('id, title')
    .in('status', ['active', 'matching'])

  if (error) {
    console.error('[Cron] Failed to fetch problems:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!problems || problems.length === 0) {
    return NextResponse.json({ message: 'No active problems to re-run', count: 0 })
  }

  // Fire match event for each problem — Inngest handles the queue
  let queued = 0
  for (const problem of problems) {
    try {
      await inngest.send({
        name: 'atlas/problem.ready-for-matching',
        data: { problemId: problem.id },
      })
      queued++
    } catch (err) {
      console.error(`[Cron] Failed to queue problem ${problem.id}:`, err)
    }
  }

  console.log(`[Cron] Weekly re-run: queued ${queued}/${problems.length} problems`)

  return NextResponse.json({
    message: 'Weekly re-run triggered',
    total: problems.length,
    queued,
  })
}
