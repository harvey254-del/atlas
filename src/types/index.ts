// ─── Domain Types ────────────────────────────────────────────────────────────

export type ProblemDomain =
  | 'health'
  | 'climate'
  | 'water'
  | 'food'
  | 'education'
  | 'infrastructure'
  | 'biodiversity'
  | 'energy'
  | 'poverty'
  | 'governance'

export type ProblemStatus =
  | 'draft'
  | 'decomposing'
  | 'active'
  | 'matching'
  | 'team_formed'
  | 'in_progress'
  | 'resolved'

export type SubProblemStatus =
  | 'open'
  | 'matching'
  | 'filled'
  | 'in_progress'
  | 'complete'

export type MatchStatus =
  | 'invited'
  | 'accepted'
  | 'declined'
  | 'completed'
  | 'dropped'

export type UserRole = 'contributor' | 'org_poster' | 'admin'

// ─── Problem Types ────────────────────────────────────────────────────────────

export interface SubProblem {
  id: string
  problem_id: string
  title: string
  description: string
  required_skills: RequiredSkill[]
  success_criteria: string
  depends_on_ids: string[]
  geographic_constraints: string[]
  estimated_weeks: number
  status: SubProblemStatus
  created_at: string
  updated_at: string
}

export interface RequiredSkill {
  name: string
  description: string
  depth: 'surface' | 'working' | 'expert'
  is_critical: boolean
}

export interface Problem {
  id: string
  title: string
  description: string
  domain: ProblemDomain
  sub_domain: string
  geographic_focus: string[]
  posted_by_org: string
  posted_by_user_id: string
  severity_score: number       // 0-100, from World Bank / UNDP data
  neglect_score: number        // 0-100, how under-resourced this is
  decomposition: SubProblem[]
  status: ProblemStatus
  resources_available: string  // funding, data, access etc
  created_at: string
  updated_at: string
}

// ─── User / Skills Types ──────────────────────────────────────────────────────

export interface SkillVector {
  user_id: string
  embedding_id: string        // Pinecone vector ID
  raw_description: string     // what they wrote / what we inferred
  domains: string[]
  depth_signals: Record<string, number>  // domain → 0-1 depth score
  behavioral_score: number    // commitment signal
  verified_outputs: VerifiedOutput[]
  last_updated: string
}

export interface VerifiedOutput {
  type: 'paper' | 'repo' | 'patent' | 'project' | 'certification'
  title: string
  url: string
  domain_tags: string[]
  verified: boolean
}

export interface UserProfile {
  id: string
  clerk_user_id: string
  name: string
  email: string
  avatar_url?: string
  timezone: string
  languages: string[]
  role: UserRole
  organization?: string
  location?: string
  bio: string
  // Skills
  skills_description: string      // free-text intake
  skills_vector?: SkillVector
  // Behavioral
  behavioral_score: number        // 0-1 commitment signal
  response_rate: number           // % of invitations responded to
  completion_rate: number         // % of accepted matches completed
  // Motivation
  motivation_tags: string[]       // what they care about
  availability_hours_week: number
  // Verification
  onboarding_complete: boolean
  skill_challenge_passed: boolean
  created_at: string
  updated_at: string
}

// ─── Match Types ──────────────────────────────────────────────────────────────

export interface CandidateMatch {
  user_id: string
  sub_problem_id: string
  match_score: number           // cosine similarity 0-1
  coverage_contribution: string[] // which skill nodes this person covers
  constraint_scores: {
    timezone_overlap: number    // hours of overlap with team
    language_match: number      // 0-1
    behavioral_score: number    // commitment
    redundancy_penalty: number  // how much they overlap with others
  }
  composite_score: number       // final weighted score
  explanation: string           // human-readable why
  status: MatchStatus
  invited_at?: string
  responded_at?: string
  created_at: string
}

export interface TeamComposition {
  id: string
  problem_id: string
  members: TeamMember[]
  coverage_map: Record<string, string>  // sub_problem_id → user_id
  coverage_score: number                // 0-1, are all nodes covered
  diversity_score: number               // 0-1
  compatibility_score: number           // 0-1
  composite_score: number
  slack_channel_id?: string
  formed_at?: string
  status: 'proposed' | 'forming' | 'active' | 'complete'
  outcome_notes?: string
  outcome_rating?: number
  created_at: string
}

export interface TeamMember {
  user_id: string
  sub_problem_ids: string[]    // which sub-problems they own
  role_description: string
  peer_ratings?: PeerRating[]
}

export interface PeerRating {
  rated_by_user_id: string
  expertise_matched_claim: number   // 1-5
  unique_contribution: number       // 1-5
  reliability: number               // 1-5
  notes?: string
  created_at: string
}

// ─── Decomposition Output ─────────────────────────────────────────────────────

export interface DecompositionResult {
  problem_id: string
  sub_problems: Omit<SubProblem, 'id' | 'created_at' | 'updated_at'>[]
  team_shape: {
    min_members: number
    max_members: number
    required_domains: string[]
    geographic_requirements: string[]
    estimated_total_weeks: number
  }
  solvability_assessment: string
  key_dependencies: string[]
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data?: T
  error?: string
  code?: string
}

export interface MatchRunResult {
  problem_id: string
  candidates_found: number
  teams_proposed: TeamComposition[]
  run_duration_ms: number
}
