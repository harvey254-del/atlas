export const dynamic = 'force-dynamic'

import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest/jobs'
import {
  decomposeProblemJob,
  runMatchingJob,
  embedUserProfileJob,
  updateBehavioralScoreJob,
} from '@/lib/inngest/jobs'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    decomposeProblemJob,
    runMatchingJob,
    embedUserProfileJob,
    updateBehavioralScoreJob,
  ],
})
