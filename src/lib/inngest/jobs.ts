import { Inngest } from 'inngest'
import { supabaseAdmin } from '@/lib/supabase/client'
import { decomposeProblem } from '@/lib/anthropic/decompose'
import { embedText, buildPersonEmbeddingText, buildSubProblemEmbeddingText } from '@/lib/openai/embed'
import { upsertPersonVector, upsertSubProblemVector } from '@/lib/pinecone/vectors'
import { assembleTeams } from '@/lib/match/engine'
import { sendMatchInvitation } from '@/lib/resend/emails'

export const inngest = new Inngest({ id: 'atlas' })

// ─── Job 1: Decompose a problem ───────────────────────────────────────────────

export const decomposeProblemJob = inngest.createFunction(
  { id: 'decompose-problem', triggers: [{ event: 'atlas/problem.submitted' }] },
  async ({ event, step }: { event: any; step: any }) => {
    const { problemId } = event.data

    const problem = await step.run('fetch-problem', async () => {
      const { data, error } = await supabaseAdmin
        .from('problems').select('*').eq('id', problemId).single()
      if (error || !data) throw new Error(`Problem not found: ${problemId}`)
      return data
    })

    await step.run('mark-decomposing', async () => {
      await supabaseAdmin.from('problems').update({ status: 'decomposing' }).eq('id', problemId)
    })

    const decomposition = await step.run('run-decomposition', async () => {
      return decomposeProblem({
        id: problem.id, title: problem.title, description: problem.description,
        domain: problem.domain, geographic_focus: problem.geographic_focus,
        resources_available: problem.resources_available,
      })
    })

    const insertedSubProblems = await step.run('insert-sub-problems', async () => {
      const toInsert = decomposition.sub_problems.map((sp: any) => ({
        problem_id: problemId, title: sp.title, description: sp.description,
        required_skills: sp.required_skills, success_criteria: sp.success_criteria,
        depends_on_ids: [], geographic_constraints: sp.geographic_constraints,
        estimated_weeks: sp.estimated_weeks, status: 'open',
      }))
      const { data, error } = await supabaseAdmin.from('sub_problems').insert(toInsert).select()
      if (error) throw new Error(`Failed to insert sub-problems: ${error.message}`)
      return data
    })

    await step.run('update-problem', async () => {
      await supabaseAdmin.from('problems').update({
        status: 'active',
        min_team_members: decomposition.team_shape.min_members,
        max_team_members: decomposition.team_shape.max_members,
        required_domains: decomposition.team_shape.required_domains,
        estimated_weeks: decomposition.team_shape.estimated_total_weeks,
      }).eq('id', problemId)
    })

    await step.run('embed-sub-problems', async () => {
      for (const sp of insertedSubProblems) {
        const text = buildSubProblemEmbeddingText(sp)
        const embedding = await embedText(text)
        const vectorId = await upsertSubProblemVector({
          subProblemId: sp.id, problemId: sp.problem_id, embedding,
          metadata: {
            type: 'sub_problem', title: sp.title, domain: problem.domain,
            geographic_constraints: sp.geographic_constraints || [],
            estimated_weeks: sp.estimated_weeks, status: sp.status,
          },
        })
        await supabaseAdmin.from('sub_problems').update({ embedding_id: vectorId }).eq('id', sp.id)
      }
    })

    await step.sendEvent('trigger-matching', {
      name: 'atlas/problem.ready-for-matching',
      data: { problemId },
    })

    return { success: true, subProblemsCreated: insertedSubProblems.length }
  }
)

// ─── Job 2: Run match engine ──────────────────────────────────────────────────

export const runMatchingJob = inngest.createFunction(
  { id: 'run-matching', triggers: [{ event: 'atlas/problem.ready-for-matching' }] },
  async ({ event, step }: { event: any; step: any }) => {
    const { problemId } = event.data

    await step.run('mark-matching', async () => {
      await supabaseAdmin.from('problems').update({ status: 'matching' }).eq('id', problemId)
    })

    const problem = await step.run('fetch-full-problem', async () => {
      const { data: p } = await supabaseAdmin.from('problems').select('*').eq('id', problemId).single()
      const { data: sps } = await supabaseAdmin.from('sub_problems').select('*').eq('problem_id', problemId)
      return { ...p, decomposition: sps || [] }
    })

    const result = await step.run('assemble-teams', async () => assembleTeams(problem))

    await step.run('log-match-run', async () => {
      await supabaseAdmin.from('match_runs').insert({
        problem_id: problemId, triggered_by: 'system',
        candidates_found: result.allCandidates.length,
        teams_proposed: result.teamCompositions.length,
        run_duration_ms: result.runDurationMs,
      })
    })

    if (result.teamCompositions.length === 0) return { success: false, reason: 'No viable teams found' }

    const topTeam = result.teamCompositions[0]

    const team = await step.run('store-team', async () => {
      const { data, error } = await supabaseAdmin.from('teams').insert({
        problem_id: problemId,
        coverage_score: topTeam.coverage_score, diversity_score: topTeam.diversity_score,
        compatibility_score: topTeam.compatibility_score, composite_score: topTeam.composite_score,
        coverage_map: topTeam.coverage_map, status: 'forming',
      }).select().single()
      if (error) throw new Error(`Failed to store team: ${error.message}`)
      return data
    })

    await step.run('invite-candidates', async () => {
      for (const candidate of result.allCandidates) {
        await supabaseAdmin.from('candidate_matches').upsert({
          user_id: candidate.user_id, sub_problem_id: candidate.sub_problem_id,
          problem_id: problemId, match_score: candidate.match_score,
          composite_score: candidate.composite_score,
          coverage_contribution: candidate.coverage_contribution,
          constraint_scores: candidate.constraint_scores,
          explanation: candidate.explanation,
          status: 'invited', invited_at: new Date().toISOString(),
        })

        await supabaseAdmin.from('notifications').insert({
          user_id: candidate.user_id, type: 'match_invite',
          title: 'You have a new match', body: candidate.explanation,
          data: { problem_id: problemId, sub_problem_id: candidate.sub_problem_id,
                  match_score: candidate.match_score },
        })

        const { data: profile } = await supabaseAdmin.from('user_profiles')
          .select('email, name').eq('id', candidate.user_id).single()

        if (profile) {
          const { data: sp } = await supabaseAdmin.from('sub_problems')
            .select('title, description').eq('id', candidate.sub_problem_id).single()
          if (sp) {
            await sendMatchInvitation({
              to: profile.email, userName: profile.name,
              problemTitle: problem.title, subProblemTitle: sp.title,
              explanation: candidate.explanation, matchScore: candidate.match_score,
              acceptUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
            })
          }
        }
      }
    })

    await step.run('update-problem-status', async () => {
      await supabaseAdmin.from('problems').update({ status: 'team_formed' }).eq('id', problemId)
    })

    return { success: true, teamId: team.id, candidatesInvited: result.allCandidates.length }
  }
)

// ─── Job 3: Embed user profile ────────────────────────────────────────────────

export const embedUserProfileJob = inngest.createFunction(
  { id: 'embed-user-profile', triggers: [{ event: 'atlas/user.profile-updated' }] },
  async ({ event, step }: { event: any; step: any }) => {
    const { userId } = event.data

    const profile = await step.run('fetch-profile', async () => {
      const { data, error } = await supabaseAdmin
        .from('user_profiles').select('*, verified_outputs(*)').eq('id', userId).single()
      if (error) throw new Error(`Profile not found: ${userId}`)
      return data
    })

    const vectorId = await step.run('embed-and-store', async () => {
      const text = buildPersonEmbeddingText({
        skills_description: profile.skills_description,
        motivation_tags: profile.motivation_tags,
        languages: profile.languages,
        location: profile.location,
        verified_outputs: profile.verified_outputs,
      })
      const embedding = await embedText(text)
      return upsertPersonVector({
        userId, embedding,
        metadata: {
          type: 'person', name: profile.name,
          domains: profile.skill_domains || [], timezone: profile.timezone,
          languages: profile.languages, behavioral_score: profile.behavioral_score,
          availability_hours: profile.availability_hours_week,
          motivation_tags: profile.motivation_tags, location: profile.location,
        },
      })
    })

    await step.run('update-embedding-id', async () => {
      await supabaseAdmin.from('user_profiles').update({ embedding_id: vectorId }).eq('id', userId)
    })

    return { success: true, vectorId }
  }
)

// ─── Job 4: Update behavioral score ──────────────────────────────────────────

export const updateBehavioralScoreJob = inngest.createFunction(
  { id: 'update-behavioral-score', triggers: [{ event: 'atlas/team.ratings-submitted' }] },
  async ({ event, step }: { event: any; step: any }) => {
    const { userId } = event.data

    await step.run('compute-and-update', async () => {
      const { data: ratings } = await supabaseAdmin.from('peer_ratings')
        .select('expertise_matched_claim, unique_contribution, reliability')
        .eq('rated_user_id', userId)

      if (!ratings || ratings.length === 0) return

      const avg = (key: string) =>
        ratings.reduce((s: number, r: any) => s + r[key], 0) / ratings.length

      const behavioralScore = Math.min(1,
        (avg('reliability') * 0.40 + avg('unique_contribution') * 0.35 + avg('expertise_matched_claim') * 0.25) / 5
      )

      await supabaseAdmin.from('user_profiles')
        .update({ behavioral_score: behavioralScore }).eq('id', userId)
    })
  }
)
