import { supabaseAdmin } from '@/lib/supabase/client'
import { findCandidatesForSubProblem, PersonCandidate } from '@/lib/pinecone/vectors'
import { embedText, buildSubProblemEmbeddingText, cosineSimilarity } from '@/lib/openai/embed'
import { generateMatchExplanation } from '@/lib/anthropic/decompose'
import { TeamComposition, SubProblem, Problem } from '@/types'

// Internal type without DB-generated id
type CandidateMatchRecord = {
  user_id: string; sub_problem_id: string; problem_id: string
  match_score: number; composite_score: number; coverage_contribution: string[]
  constraint_scores: { timezone_overlap: number; language_match: number; behavioral_score: number; redundancy_penalty: number }
  explanation: string; status: string; created_at: string
  invited_at?: string
}
type CandidateMatch = CandidateMatchRecord

// ─── Timezone overlap calculator ──────────────────────────────────────────────
// Returns hours of overlap between two timezone offsets (assumes 8hr workday)

function timezoneOverlapHours(tz1: string, tz2: string): number {
  const TIMEZONE_OFFSETS: Record<string, number> = {
    'UTC': 0, 'US/Eastern': -5, 'US/Central': -6, 'US/Mountain': -7,
    'US/Pacific': -8, 'Europe/London': 0, 'Europe/Paris': 1,
    'Europe/Berlin': 1, 'Asia/Kolkata': 5.5, 'Asia/Tokyo': 9,
    'Asia/Singapore': 8, 'Asia/Shanghai': 8, 'Africa/Lagos': 1,
    'Africa/Nairobi': 3, 'America/Sao_Paulo': -3, 'Australia/Sydney': 11,
  }

  const off1 = TIMEZONE_OFFSETS[tz1] ?? 0
  const off2 = TIMEZONE_OFFSETS[tz2] ?? 0
  const diff = Math.abs(off1 - off2)

  // 8-hour workday, overlap decreases with timezone difference
  const overlap = Math.max(0, 8 - diff)
  return Math.min(overlap, 8)
}

// ─── Skill coverage calculator ────────────────────────────────────────────────
// Returns a 0-1 score for how well a set of candidates covers all required skills

function computeCoverageScore(
  subProblems: SubProblem[],
  assignments: Map<string, string>  // subProblemId → userId
): number {
  const totalNodes = subProblems.length
  const coveredNodes = subProblems.filter(sp => assignments.has(sp.id)).length
  return totalNodes === 0 ? 0 : coveredNodes / totalNodes
}

// ─── Redundancy penalty ───────────────────────────────────────────────────────
// Penalizes teams where members have highly overlapping skills

function computeRedundancyPenalty(
  candidates: PersonCandidate[],
  userEmbeddings: Map<string, number[]>
): number {
  if (candidates.length <= 1) return 0

  let totalSimilarity = 0
  let pairs = 0

  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const embA = userEmbeddings.get(candidates[i].userId)
      const embB = userEmbeddings.get(candidates[j].userId)
      if (embA && embB) {
        totalSimilarity += cosineSimilarity(embA, embB)
        pairs++
      }
    }
  }

  return pairs === 0 ? 0 : totalSimilarity / pairs  // 0 = no redundancy, 1 = identical
}

// ─── Core team assembly algorithm ─────────────────────────────────────────────

export interface TeamAssemblyResult {
  teamCompositions: TeamComposition[]
  allCandidates: CandidateMatch[]
  runDurationMs: number
}

export async function assembleTeams(problem: Problem): Promise<TeamAssemblyResult> {
  const startTime = Date.now()

  const subProblems = problem.decomposition
  if (!subProblems || subProblems.length === 0) {
    throw new Error('Problem has no decomposition — run decomposition first')
  }

  // ── Step 1: Embed each sub-problem ──────────────────────────────────────────
  const subProblemEmbeddings = new Map<string, number[]>()

  for (const sp of subProblems) {
    const text = buildSubProblemEmbeddingText(sp)
    const embedding = await embedText(text)
    subProblemEmbeddings.set(sp.id, embedding)
  }

  // ── Step 2: Retrieve candidate pool per sub-problem ──────────────────────────
  // For each sub-problem, find top 30 people from Pinecone
  const candidatesBySubProblem = new Map<string, PersonCandidate[]>()
  const allUserIds = new Set<string>()

  for (const sp of subProblems) {
    const embedding = subProblemEmbeddings.get(sp.id)!
    const candidates = await findCandidatesForSubProblem({
      subProblemEmbedding: embedding,
      topK: 30,
      filter: { min_behavioral_score: 0.2 },
    })

    candidatesBySubProblem.set(sp.id, candidates)
    candidates.forEach(c => allUserIds.add(c.userId))
  }

  // ── Step 3: Fetch full profiles for all candidate users ──────────────────────
  const { data: profiles } = await supabaseAdmin
    .from('user_profiles')
    .select('id, name, timezone, languages, behavioral_score, availability_hours_week, skills_description, embedding_id')
    .in('id', Array.from(allUserIds))

  const profileMap = new Map((profiles || []).map(p => [p.id, p]))

  // ── Step 4: Score each candidate against each sub-problem ────────────────────
  const scoredCandidates: Map<string, CandidateMatch[]> = new Map()

  for (const sp of subProblems) {
    const candidates = candidatesBySubProblem.get(sp.id) || []
    const scored: CandidateMatch[] = []

    for (const candidate of candidates) {
      const profile = profileMap.get(candidate.userId)
      if (!profile) continue

      // Constraint scores
      const behavioralScore = profile.behavioral_score || 0.5

      // Language match (does candidate speak the required language for this sub-problem?)
      const geoConstraints = sp.geographic_constraints || []
      const userLanguages = (profile.languages || ['en']) as string[]
      const languageMatch = geoConstraints.length === 0 ? 1.0 :
        userLanguages.some(l =>
          geoConstraints.some(g => g.toLowerCase().includes(l.toLowerCase()))
        ) ? 1.0 : 0.7  // not zero — language is preference, not hard block for most

      // Composite score:
      // 50% raw vector similarity, 25% behavioral, 15% language match, 10% availability
      const availabilityScore = Math.min((profile.availability_hours_week || 5) / 20, 1)
      const compositeScore =
        (candidate.score * 0.50) +
        (behavioralScore * 0.25) +
        (languageMatch * 0.15) +
        (availabilityScore * 0.10)

      scored.push({
        user_id: candidate.userId,
        sub_problem_id: sp.id,
        problem_id: problem.id,
        match_score: candidate.score,
        composite_score: compositeScore,
        coverage_contribution: candidate.metadata.domains,
        constraint_scores: {
          timezone_overlap: 8,  // will be refined in team assembly
          language_match: languageMatch,
          behavioral_score: behavioralScore,
          redundancy_penalty: 0,  // will be computed in team context
        },
        explanation: '',  // generated async after team is assembled
        status: 'invited',
        created_at: new Date().toISOString(),
      })
    }

    // Sort by composite score descending
    scored.sort((a, b) => b.composite_score - a.composite_score)
    scoredCandidates.set(sp.id, scored)
  }

  // ── Step 5: Team assembly via greedy coverage + constraint satisfaction ───────
  // For each sub-problem, pick the best available candidate not already on the team.
  // This is a greedy approximation — good enough for v1, replace with OR-Tools in v2.

  const proposedTeams: TeamComposition[] = []

  // Generate top 3 team compositions by iterating with different starting constraints
  const configurations = [
    { minBehavioral: 0.6, requireTimezoneOverlap: 4 },
    { minBehavioral: 0.4, requireTimezoneOverlap: 2 },
    { minBehavioral: 0.2, requireTimezoneOverlap: 0 },
  ]

  for (const config of configurations) {
    const assignedUsers = new Set<string>()
    const assignments = new Map<string, string>()  // subProblemId → userId
    const teamCandidates: PersonCandidate[] = []
    const coverageMap: Record<string, string> = {}

    for (const sp of subProblems) {
      const candidates = scoredCandidates.get(sp.id) || []

      for (const candidate of candidates) {
        if (assignedUsers.has(candidate.user_id)) continue
        if (candidate.constraint_scores.behavioral_score < config.minBehavioral) continue

        const profile = profileMap.get(candidate.user_id)
        if (!profile) continue

        // Check timezone overlap with existing team members
        let minOverlap = 8
        for (const existingUser of assignedUsers) {
          const existingProfile = profileMap.get(existingUser)
          if (existingProfile) {
            const overlap = timezoneOverlapHours(profile.timezone, existingProfile.timezone)
            minOverlap = Math.min(minOverlap, overlap)
          }
        }

        if (minOverlap < config.requireTimezoneOverlap && assignedUsers.size > 0) continue

        // This candidate works — assign them
        assignments.set(sp.id, candidate.user_id)
        assignedUsers.add(candidate.user_id)
        coverageMap[sp.id] = candidate.user_id

        const pc = candidatesBySubProblem.get(sp.id)?.find(c => c.userId === candidate.user_id)
        if (pc) teamCandidates.push(pc)
        break
      }
    }

    const coverageScore = computeCoverageScore(subProblems, assignments)

    // Only propose teams with at least 50% coverage
    if (coverageScore < 0.5) continue

    const diversityScore = teamCandidates.length > 0 ?
      Math.min(new Set(teamCandidates.flatMap(c => c.metadata.domains)).size / 8, 1) : 0

    const compositeScore = (coverageScore * 0.5) + (diversityScore * 0.3) + 0.2

    proposedTeams.push({
      id: `proposed_${Date.now()}_${proposedTeams.length}`,
      problem_id: problem.id,
      members: Array.from(assignedUsers).map(userId => {
        const subProblemIds = Array.from(assignments.entries())
          .filter(([, uid]) => uid === userId)
          .map(([spId]) => spId)
        return {
          user_id: userId,
          sub_problem_ids: subProblemIds,
          role_description: subProblems
            .filter(sp => subProblemIds.includes(sp.id))
            .map(sp => sp.title)
            .join(', '),
        }
      }),
      coverage_map: coverageMap,
      coverage_score: coverageScore,
      diversity_score: diversityScore,
      compatibility_score: 0.7,  // simplified for v1
      composite_score: compositeScore,
      status: 'proposed',
      created_at: new Date().toISOString(),
    })
  }

  // Sort by composite score
  proposedTeams.sort((a, b) => b.composite_score - a.composite_score)

  // ── Step 6: Generate match explanations for top team ─────────────────────────
  // Only do this for the top proposed team to save API calls
  const topTeam = proposedTeams[0]
  const allCandidates: CandidateMatch[] = []

  if (topTeam) {
    for (const member of topTeam.members) {
      const profile = profileMap.get(member.user_id)
      if (!profile) continue

      const sp = subProblems.find(s => member.sub_problem_ids.includes(s.id))
      if (!sp) continue

      const explanation = await generateMatchExplanation({
        userName: profile.name,
        subProblemTitle: sp.title,
        subProblemDescription: sp.description,
        userSkillsDescription: profile.skills_description,
        matchScore: candidatesBySubProblem.get(sp.id)?.find(c => c.userId === member.user_id)?.score || 0,
        coverageContribution: profile.skills_description.split(' ').slice(0, 5),
      })

      const spCandidates = scoredCandidates.get(sp.id) || []
      const candidateRecord = spCandidates.find(c => c.user_id === member.user_id)
      if (candidateRecord) {
        allCandidates.push({ ...candidateRecord, explanation, invited_at: new Date().toISOString() })
      }
    }
  }

  return {
    teamCompositions: proposedTeams,
    allCandidates,
    runDurationMs: Date.now() - startTime,
  }
}
