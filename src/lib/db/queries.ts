// ─── Atlas Database Layer ─────────────────────────────────────────────────────
// All database queries live here.
// Pages and API routes import from this file — never from supabase/client directly.
// This means:
//   - One place to add caching
//   - One place to add logging
//   - One place to fix a query
//   - Easy to mock for tests

import { supabaseAdmin } from '@/lib/supabase/client'
import { PAGINATION } from '@/constants'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProblemRow = {
  id: string
  title: string
  description: string
  domain: string
  sub_domain: string | null
  geographic_focus: string[]
  posted_by_org: string
  posted_by_user_id: string
  severity_score: number
  neglect_score: number
  resources_available: string
  status: string
  min_team_members: number | null
  max_team_members: number | null
  required_domains: string[] | null
  estimated_weeks: number | null
  created_at: string
  updated_at: string
}

export type SubProblemRow = {
  id: string
  problem_id: string
  title: string
  description: string
  required_skills: any[]
  success_criteria: string
  depends_on_ids: string[]
  geographic_constraints: string[]
  estimated_weeks: number
  embedding_id: string | null
  status: string
  created_at: string
  updated_at: string
}

export type ProfileRow = {
  id: string
  clerk_user_id: string
  name: string
  email: string
  avatar_url: string | null
  timezone: string
  languages: string[]
  role: string
  organization: string | null
  location: string | null
  bio: string
  skills_description: string
  embedding_id: string | null
  skill_domains: string[] | null
  depth_signals: any | null
  behavioral_score: number
  response_rate: number
  completion_rate: number
  motivation_tags: string[]
  availability_hours_week: number
  onboarding_complete: boolean
  skill_challenge_passed: boolean
  created_at: string
  updated_at: string
}

export type MatchRow = {
  id: string
  user_id: string
  sub_problem_id: string
  problem_id: string
  match_score: number
  composite_score: number
  coverage_contribution: string[]
  constraint_scores: any
  explanation: string
  status: string
  invited_at: string | null
  responded_at: string | null
  created_at: string
}

export type TeamRow = {
  id: string
  problem_id: string
  coverage_score: number
  diversity_score: number
  compatibility_score: number
  composite_score: number
  coverage_map: any
  slack_channel_id: string | null
  slack_channel_url: string | null
  status: string
  formed_at: string | null
  completed_at: string | null
  outcome_notes: string | null
  outcome_rating: number | null
  created_at: string
  updated_at: string
}

// ─── Problems ─────────────────────────────────────────────────────────────────

export async function getProblems(params: {
  status?: string
  domain?: string
  limit?: number
  offset?: number
}) {
  const limit  = Math.min(params.limit  || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT)
  const offset = params.offset || 0

  let query = supabaseAdmin
    .from('problems')
    .select(`
      id, title, description, domain, sub_domain, geographic_focus,
      posted_by_org, severity_score, neglect_score, status,
      min_team_members, max_team_members, required_domains, estimated_weeks,
      created_at,
      sub_problems(id, status)
    `, { count: 'exact' })
    .eq('status', params.status || 'active')
    .order('neglect_score', { ascending: false })
    .order('severity_score', { ascending: false })
    .range(offset, offset + limit - 1)

  if (params.domain) {
    query = query.eq('domain', params.domain)
  }

  const { data, error, count } = await query

  if (error) throw new Error(`getProblems failed: ${error.message}`)
  return { data: data || [], count: count || 0, offset, limit }
}

export async function getProblemById(id: string) {
  const { data: problem, error } = await supabaseAdmin
    .from('problems')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null

  const { data: subProblems } = await supabaseAdmin
    .from('sub_problems')
    .select('*')
    .eq('problem_id', id)
    .order('created_at')

  return { ...problem, decomposition: subProblems || [] }
}

export async function createProblem(data: {
  title: string
  description: string
  domain: string
  sub_domain?: string
  geographic_focus: string[]
  posted_by_org: string
  posted_by_user_id: string
  resources_available?: string
  severity_score: number
  neglect_score: number
}) {
  const { data: problem, error } = await supabaseAdmin
    .from('problems')
    .insert({ ...data, status: 'draft' })
    .select()
    .single()

  if (error) throw new Error(`createProblem failed: ${error.message}`)
  return problem
}

export async function updateProblemStatus(id: string, status: string) {
  const { error } = await supabaseAdmin
    .from('problems')
    .update({ status })
    .eq('id', id)

  if (error) throw new Error(`updateProblemStatus failed: ${error.message}`)
}

// ─── Sub-problems ─────────────────────────────────────────────────────────────

export async function createSubProblems(subProblems: Omit<SubProblemRow,
  'id' | 'embedding_id' | 'created_at' | 'updated_at'>[]) {
  const { data, error } = await supabaseAdmin
    .from('sub_problems')
    .insert(subProblems)
    .select()

  if (error) throw new Error(`createSubProblems failed: ${error.message}`)
  return data || []
}

export async function updateSubProblemEmbeddingId(id: string, embeddingId: string) {
  const { error } = await supabaseAdmin
    .from('sub_problems')
    .update({ embedding_id: embeddingId })
    .eq('id', id)

  if (error) throw new Error(`updateSubProblemEmbeddingId failed: ${error.message}`)
}

export async function getSubProblemsByProblem(problemId: string) {
  const { data, error } = await supabaseAdmin
    .from('sub_problems')
    .select('*')
    .eq('problem_id', problemId)
    .order('created_at')

  if (error) throw new Error(`getSubProblemsByProblem failed: ${error.message}`)
  return data || []
}

// ─── Profiles ─────────────────────────────────────────────────────────────────

export async function getProfileByClerkId(clerkUserId: string) {
  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*, verified_outputs(*)')
    .eq('clerk_user_id', clerkUserId)
    .single()

  if (error?.code === 'PGRST116') return null  // Not found
  if (error) throw new Error(`getProfileByClerkId failed: ${error.message}`)
  return data
}

export async function getProfileById(id: string) {
  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return data
}

export async function createProfile(data: Partial<ProfileRow> & {
  clerk_user_id: string
  name: string
  email: string
}) {
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .insert({ onboarding_complete: true, ...data })
    .select()
    .single()

  if (error) throw new Error(`createProfile failed: ${error.message}`)
  return profile
}

export async function updateProfile(id: string, data: Partial<ProfileRow>) {
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .update(data)
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(`updateProfile failed: ${error.message}`)
  return profile
}

export async function getProfilesByIds(ids: string[]) {
  if (ids.length === 0) return []

  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .select('id, name, timezone, languages, behavioral_score, availability_hours_week, skills_description, embedding_id')
    .in('id', ids)

  if (error) throw new Error(`getProfilesByIds failed: ${error.message}`)
  return data || []
}

// ─── Matches ──────────────────────────────────────────────────────────────────

export async function getMatchesForUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('candidate_matches')
    .select(`
      *,
      sub_problems(title, description, estimated_weeks),
      problems(title, domain, posted_by_org)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) throw new Error(`getMatchesForUser failed: ${error.message}`)
  return data || []
}

export async function getMatchesForProblem(problemId: string) {
  const { data, error } = await supabaseAdmin
    .from('candidate_matches')
    .select('status, user_id, sub_problem_id')
    .eq('problem_id', problemId)

  if (error) throw new Error(`getMatchesForProblem failed: ${error.message}`)
  return data || []
}

export async function upsertMatch(data: {
  user_id: string
  sub_problem_id: string
  problem_id: string
  match_score: number
  composite_score: number
  coverage_contribution: string[]
  constraint_scores: any
  explanation: string
  status: string
  invited_at: string
}) {
  const { error } = await supabaseAdmin
    .from('candidate_matches')
    .upsert(data)

  if (error) throw new Error(`upsertMatch failed: ${error.message}`)
}

export async function updateMatchStatus(
  userId: string,
  subProblemId: string,
  status: string
) {
  const { data, error } = await supabaseAdmin
    .from('candidate_matches')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('sub_problem_id', subProblemId)
    .eq('status', 'invited')
    .select()
    .single()

  if (error) throw new Error(`updateMatchStatus failed: ${error.message}`)
  return data
}

// ─── Teams ────────────────────────────────────────────────────────────────────

export async function createTeam(data: {
  problem_id: string
  coverage_score: number
  diversity_score: number
  compatibility_score: number
  composite_score: number
  coverage_map: any
}) {
  const { data: team, error } = await supabaseAdmin
    .from('teams')
    .insert({ ...data, status: 'forming' })
    .select()
    .single()

  if (error) throw new Error(`createTeam failed: ${error.message}`)
  return team
}

export async function activateTeam(problemId: string) {
  const { data: team, error } = await supabaseAdmin
    .from('teams')
    .update({ status: 'active', formed_at: new Date().toISOString() })
    .eq('problem_id', problemId)
    .eq('status', 'forming')
    .select()
    .single()

  if (error) throw new Error(`activateTeam failed: ${error.message}`)
  return team
}

export async function addTeamMembers(teamId: string, userIds: string[]) {
  const members = userIds.map(userId => ({
    team_id: teamId,
    user_id: userId,
    joined_at: new Date().toISOString(),
  }))

  const { error } = await supabaseAdmin.from('team_members').insert(members)
  if (error) throw new Error(`addTeamMembers failed: ${error.message}`)
}

export async function getTeamsForUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('team_members')
    .select('*, teams(*, problems(title, domain))')
    .eq('user_id', userId)
    .limit(10)

  if (error) throw new Error(`getTeamsForUser failed: ${error.message}`)
  return data || []
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function createNotification(data: {
  user_id: string
  type: string
  title: string
  body: string
  data?: any
}) {
  const { error } = await supabaseAdmin.from('notifications').insert(data)
  if (error) throw new Error(`createNotification failed: ${error.message}`)
}

export async function markNotificationRead(userId: string, subProblemId: string) {
  await supabaseAdmin
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .contains('data', { sub_problem_id: subProblemId })
}

export async function getUnreadNotifications(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .eq('read', false)
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) throw new Error(`getUnreadNotifications failed: ${error.message}`)
  return data || []
}

// ─── Match runs (audit log) ───────────────────────────────────────────────────

export async function logMatchRun(data: {
  problem_id: string
  triggered_by: string
  candidates_found: number
  teams_proposed: number
  run_duration_ms: number
  error?: string
}) {
  const { error } = await supabaseAdmin.from('match_runs').insert(data)
  if (error) console.error('Failed to log match run:', error.message)
  // Non-fatal — don't throw
}

// ─── Peer ratings ─────────────────────────────────────────────────────────────

export async function getPeerRatingsForUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('peer_ratings')
    .select('expertise_matched_claim, unique_contribution, reliability')
    .eq('rated_user_id', userId)

  if (error) throw new Error(`getPeerRatingsForUser failed: ${error.message}`)
  return data || []
}

export async function submitPeerRating(data: {
  team_id: string
  rated_user_id: string
  rated_by_user_id: string
  expertise_matched_claim: number
  unique_contribution: number
  reliability: number
  notes?: string
}) {
  const { error } = await supabaseAdmin
    .from('peer_ratings')
    .upsert(data)

  if (error) throw new Error(`submitPeerRating failed: ${error.message}`)
}
