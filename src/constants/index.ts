// ─── Atlas Constants — Local-First Edition ───────────────────────────────────
// Single source of truth for all magic values.
// If you need to change a domain name, a score threshold, or a model string,
// you change it here and nowhere else.

// ─── Domains ──────────────────────────────────────────────────────────────────

export const PROBLEM_DOMAINS = [
  'health', 'climate', 'water', 'food', 'education',
  'infrastructure', 'biodiversity', 'energy', 'poverty', 'governance',
] as const

export type ProblemDomain = typeof PROBLEM_DOMAINS[number]

// ─── Problem lifecycle ────────────────────────────────────────────────────────

export const PROBLEM_STATUSES = [
  'draft', 'decomposing', 'active', 'matching',
  'team_formed', 'in_progress', 'resolved',
] as const

export const SUB_PROBLEM_STATUSES = [
  'open', 'matching', 'filled', 'in_progress', 'complete',
] as const

export const MATCH_STATUSES = [
  'invited', 'accepted', 'declined', 'completed', 'dropped',
] as const

export const TEAM_STATUSES = [
  'proposed', 'forming', 'active', 'complete',
] as const

// ─── Match engine config ──────────────────────────────────────────────────────

export const MATCH_CONFIG = {
  // How many candidates to retrieve from vector store per sub-problem
  CANDIDATE_POOL_SIZE: 30,

  // Minimum behavioral score to appear in match results
  MIN_BEHAVIORAL_SCORE: 0.2,

  // Composite score weights (must sum to 1.0)
  SCORE_WEIGHTS: {
    VECTOR_SIMILARITY: 0.50,
    BEHAVIORAL:        0.25,
    LANGUAGE_MATCH:    0.15,
    AVAILABILITY:      0.10,
  },

  // Team composition scoring weights
  TEAM_SCORE_WEIGHTS: {
    COVERAGE:      0.50,
    DIVERSITY:     0.30,
    COMPATIBILITY: 0.20,
  },

  // Team assembly passes — each pass relaxes constraints progressively
  ASSEMBLY_PASSES: [
    { minBehavioral: 0.6, requireTimezoneOverlapHours: 4 },
    { minBehavioral: 0.4, requireTimezoneOverlapHours: 2 },
    { minBehavioral: 0.2, requireTimezoneOverlapHours: 0 },
  ],

  // Minimum team coverage to be considered a viable proposal
  MIN_COVERAGE_SCORE: 0.5,

  // Number of team compositions to propose per problem
  MAX_TEAM_PROPOSALS: 3,
} as const

// ─── Embedding config ─────────────────────────────────────────────────────────
// Two options: local (no API key) or OpenAI (if key provided)

// Local-first: sentence-transformers, 384 dim, runs on user's machine
export const LOCAL_EMBEDDING_CONFIG = {
  MODEL:      'all-MiniLM-L6-v2',
  DIMENSIONS: 384,
  MAX_TOKENS: 8000,
  DESCRIPTION: 'Local sentence-transformers — no API key needed, runs on user\'s machine',
}

// OpenAI: text-embedding-3-large, 3072 dim, API key required
export const OPENAI_EMBEDDING_CONFIG = {
  MODEL:      'text-embedding-3-large',
  DIMENSIONS: 3072,
  MAX_TOKENS: 8000,
  DESCRIPTION: 'OpenAI embeddings — requires OPENAI_API_KEY env var',
}

// Default: use local embeddings
export const EMBEDDING_CONFIG = LOCAL_EMBEDDING_CONFIG

// ─── Pinecone config ──────────────────────────────────────────────────────────
// Set PINECONE_API_KEY=true in env to enable Pinecone cloud fallback
// Otherwise: ChromaDB local-first, no API keys needed

export const PINECONE_CONFIG = {
  INDEX_NAME: process.env.PINECONE_INDEX || 'atlas-skills',
  CLOUD: 'aws' as const,
  REGION: 'us-east-1' as const,
  METRIC: 'cosine' as const,
  // When PINECONE_API_KEY is not set, ChromaDB is used instead
  LOCAL_FIRST: !process.env.PINECONE_API_KEY,
}

// ─── Behavioral score weights ─────────────────────────────────────────────────

export const BEHAVIORAL_WEIGHTS = {
  RELIABILITY:          0.40,
  UNIQUE_CONTRIBUTION:  0.35,
  EXPERTISE_MATCH:      0.25,
} as const

// ─── Pagination defaults ──────────────────────────────────────────────────────

export const PAGINATION = {
  DEFAULT_LIMIT:  20,
  MAX_LIMIT:      50,
} as const

// ─── Scoring thresholds ───────────────────────────────────────────────────────

export const SCORE_THRESHOLDS = {
  // Severity/neglect above this shows red highlight
  HIGH_SEVERITY:  80,
  HIGH_NEGLECT:   80,

  // Match score above this is highlighted as strong match
  STRONG_MATCH:   0.75,
} as const

// ─── Timezone offsets ─────────────────────────────────────────────────────────
// Used for timezone overlap calculation in team assembly

export const TIMEZONE_OFFSETS: Record<string, number> = {
  'UTC':               0,
  'US/Eastern':       -5,
  'US/Central':       -6,
  'US/Mountain':      -7,
  'US/Pacific':       -8,
  'Europe/London':     0,
  'Europe/Paris':      1,
  'Europe/Berlin':     1,
  'Asia/Kolkata':      5.5,
  'Asia/Tokyo':        9,
  'Asia/Singapore':    8,
  'Asia/Shanghai':     8,
  'Africa/Lagos':      1,
  'Africa/Nairobi':    3,
  'America/Sao_Paulo': -3,
  'Australia/Sydney':  11,
}

// ─── Inngest event names ──────────────────────────────────────────────────────
// Typed event names prevent typos across jobs

export const INNGEST_EVENTS = {
  PROBLEM_SUBMITTED:       'atlas/problem.submitted',
  PROBLEM_READY_TO_MATCH:  'atlas/problem.ready-for-matching',
  PROFILE_UPDATED:         'atlas/user.profile-updated',
  RATINGS_SUBMITTED:       'atlas/team.ratings-submitted',
} as const

// ─── API route paths ──────────────────────────────────────────────────────────

export const API_ROUTES = {
  PROBLEMS:  '/api/problems',
  PROFILE:   '/api/profile',
  MATCHES:   '/api/matches',
  INNGEST:   '/api/inngest',
} as const

// ─── App routes ───────────────────────────────────────────────────────────────

export const APP_ROUTES = {
  HOME:        '/',
  SIGN_IN:     '/sign-in',
  SIGN_UP:     '/sign-up',
  DASHBOARD:   '/dashboard',
  ONBOARDING:  '/onboarding',
  PROBLEMS:    '/problems',
  NEW_PROBLEM: '/problems/new',
  PROFILE:     '/profile/edit',
} as const

// ─── Local-first deployment notes ────────────────────────────────────────────
//
// To run Atlas completely locally (no API keys, no hosted services):
//
// 1. Embeddings: `all-MiniLM-L6-v2` via sentence-transformers — runs on user's machine
// 2. Vector store: ChromaDB embedded — `docker run -p 8000:8000 chromadb/chroma` or npm install chromadb
// 3. Auth: Supabase Auth (free) or simple email/password — supabase project URL + anon key
// 4. Decomposition: Anthropic Claude API key (optional — can be removed for v1 without decomposition)
// 5. Background jobs: Remove Inngest dependency — run scripts manually or add simple cron
//
// To use hosted alternatives:
// - Set OPENAI_API_KEY for OpenAI embeddings
// - Set PINECONE_API_KEY for Pinecone vector store
// - Set ANTHROPIC_API_KEY for problem decomposition
// - Deploy Supabase project for auth + database