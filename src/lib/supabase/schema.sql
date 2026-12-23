-- ═══════════════════════════════════════════════════════════════════════════
-- ATLAS — Complete Database Schema
-- Run this in Supabase SQL Editor (in order)
-- ═══════════════════════════════════════════════════════════════════════════

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for fuzzy text search

-- ─── ENUMS ───────────────────────────────────────────────────────────────────

CREATE TYPE problem_domain AS ENUM (
  'health', 'climate', 'water', 'food', 'education',
  'infrastructure', 'biodiversity', 'energy', 'poverty', 'governance'
);

CREATE TYPE problem_status AS ENUM (
  'draft', 'decomposing', 'active', 'matching',
  'team_formed', 'in_progress', 'resolved'
);

CREATE TYPE sub_problem_status AS ENUM (
  'open', 'matching', 'filled', 'in_progress', 'complete'
);

CREATE TYPE match_status AS ENUM (
  'invited', 'accepted', 'declined', 'completed', 'dropped'
);

CREATE TYPE user_role AS ENUM (
  'contributor', 'org_poster', 'admin'
);

CREATE TYPE skill_depth AS ENUM (
  'surface', 'working', 'expert'
);

CREATE TYPE output_type AS ENUM (
  'paper', 'repo', 'patent', 'project', 'certification'
);

CREATE TYPE team_status AS ENUM (
  'proposed', 'forming', 'active', 'complete'
);

-- ─── USER PROFILES ───────────────────────────────────────────────────────────

CREATE TABLE user_profiles (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_user_id           TEXT UNIQUE NOT NULL,
  name                    TEXT NOT NULL,
  email                   TEXT UNIQUE NOT NULL,
  avatar_url              TEXT,
  timezone                TEXT NOT NULL DEFAULT 'UTC',
  languages               TEXT[] NOT NULL DEFAULT '{"en"}',
  role                    user_role NOT NULL DEFAULT 'contributor',
  organization            TEXT,
  location                TEXT,
  bio                     TEXT NOT NULL DEFAULT '',

  -- Skills
  skills_description      TEXT NOT NULL DEFAULT '',
  embedding_id            TEXT,            -- Pinecone vector ID
  skill_domains           TEXT[],          -- detected domains
  depth_signals           JSONB,           -- domain → depth score

  -- Behavioral signals
  behavioral_score        FLOAT NOT NULL DEFAULT 0.5 CHECK (behavioral_score BETWEEN 0 AND 1),
  response_rate           FLOAT NOT NULL DEFAULT 1.0 CHECK (response_rate BETWEEN 0 AND 1),
  completion_rate         FLOAT NOT NULL DEFAULT 1.0 CHECK (completion_rate BETWEEN 0 AND 1),

  -- Motivation
  motivation_tags         TEXT[] NOT NULL DEFAULT '{}',
  availability_hours_week INTEGER NOT NULL DEFAULT 5 CHECK (availability_hours_week BETWEEN 0 AND 80),

  -- Verification
  onboarding_complete     BOOLEAN NOT NULL DEFAULT FALSE,
  skill_challenge_passed  BOOLEAN NOT NULL DEFAULT FALSE,

  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Verified outputs linked to users
CREATE TABLE verified_outputs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  type          output_type NOT NULL,
  title         TEXT NOT NULL,
  url           TEXT NOT NULL,
  domain_tags   TEXT[] NOT NULL DEFAULT '{}',
  verified      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── PROBLEMS ────────────────────────────────────────────────────────────────

CREATE TABLE problems (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title                 TEXT NOT NULL,
  description           TEXT NOT NULL,
  domain                problem_domain NOT NULL,
  sub_domain            TEXT,
  geographic_focus      TEXT[] NOT NULL DEFAULT '{}',
  posted_by_org         TEXT NOT NULL,
  posted_by_user_id     UUID NOT NULL REFERENCES user_profiles(id),

  -- Scoring
  severity_score        FLOAT NOT NULL DEFAULT 50 CHECK (severity_score BETWEEN 0 AND 100),
  neglect_score         FLOAT NOT NULL DEFAULT 50 CHECK (neglect_score BETWEEN 0 AND 100),

  -- Context
  resources_available   TEXT NOT NULL DEFAULT '',
  status                problem_status NOT NULL DEFAULT 'draft',

  -- Team shape (populated after decomposition)
  min_team_members      INTEGER,
  max_team_members      INTEGER,
  required_domains      TEXT[],
  estimated_weeks       INTEGER,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sub-problems (nodes in the dependency graph)
CREATE TABLE sub_problems (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id              UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  title                   TEXT NOT NULL,
  description             TEXT NOT NULL,
  required_skills         JSONB NOT NULL DEFAULT '[]',  -- RequiredSkill[]
  success_criteria        TEXT NOT NULL,
  depends_on_ids          UUID[] NOT NULL DEFAULT '{}',
  geographic_constraints  TEXT[] NOT NULL DEFAULT '{}',
  estimated_weeks         INTEGER NOT NULL DEFAULT 4,
  embedding_id            TEXT,   -- Pinecone vector ID for this sub-problem
  status                  sub_problem_status NOT NULL DEFAULT 'open',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MATCHES ─────────────────────────────────────────────────────────────────

CREATE TABLE candidate_matches (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  sub_problem_id        UUID NOT NULL REFERENCES sub_problems(id) ON DELETE CASCADE,
  problem_id            UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,

  -- Scores
  match_score           FLOAT NOT NULL CHECK (match_score BETWEEN 0 AND 1),
  composite_score       FLOAT NOT NULL CHECK (composite_score BETWEEN 0 AND 1),
  coverage_contribution TEXT[] NOT NULL DEFAULT '{}',
  constraint_scores     JSONB NOT NULL DEFAULT '{}',

  -- Human-readable explanation
  explanation           TEXT NOT NULL DEFAULT '',

  -- Status tracking
  status                match_status NOT NULL DEFAULT 'invited',
  invited_at            TIMESTAMPTZ,
  responded_at          TIMESTAMPTZ,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, sub_problem_id)
);

-- ─── TEAMS ───────────────────────────────────────────────────────────────────

CREATE TABLE teams (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id          UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,

  -- Scores
  coverage_score      FLOAT NOT NULL DEFAULT 0 CHECK (coverage_score BETWEEN 0 AND 1),
  diversity_score     FLOAT NOT NULL DEFAULT 0 CHECK (diversity_score BETWEEN 0 AND 1),
  compatibility_score FLOAT NOT NULL DEFAULT 0 CHECK (compatibility_score BETWEEN 0 AND 1),
  composite_score     FLOAT NOT NULL DEFAULT 0 CHECK (composite_score BETWEEN 0 AND 1),

  -- Coverage map: sub_problem_id → user_id (JSONB)
  coverage_map        JSONB NOT NULL DEFAULT '{}',

  -- Communication
  slack_channel_id    TEXT,
  slack_channel_url   TEXT,

  -- Lifecycle
  status              team_status NOT NULL DEFAULT 'proposed',
  formed_at           TIMESTAMPTZ,
  completed_at        TIMESTAMPTZ,
  outcome_notes       TEXT,
  outcome_rating      FLOAT CHECK (outcome_rating BETWEEN 0 AND 5),

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Team members (many-to-many: teams ↔ users)
CREATE TABLE team_members (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id             UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  sub_problem_ids     UUID[] NOT NULL DEFAULT '{}',
  role_description    TEXT NOT NULL DEFAULT '',
  joined_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(team_id, user_id)
);

-- Peer ratings (submitted at end of sprint)
CREATE TABLE peer_ratings (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id                   UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  rated_user_id             UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  rated_by_user_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  expertise_matched_claim   INTEGER NOT NULL CHECK (expertise_matched_claim BETWEEN 1 AND 5),
  unique_contribution       INTEGER NOT NULL CHECK (unique_contribution BETWEEN 1 AND 5),
  reliability               INTEGER NOT NULL CHECK (reliability BETWEEN 1 AND 5),
  notes                     TEXT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(team_id, rated_user_id, rated_by_user_id)
);

-- ─── MATCH RUNS (audit log) ───────────────────────────────────────────────────

CREATE TABLE match_runs (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id          UUID NOT NULL REFERENCES problems(id),
  triggered_by        TEXT NOT NULL DEFAULT 'system',  -- 'system' | user_id
  candidates_found    INTEGER NOT NULL DEFAULT 0,
  teams_proposed      INTEGER NOT NULL DEFAULT 0,
  run_duration_ms     INTEGER,
  error               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,  -- 'match_invite' | 'team_formed' | 'sprint_ending' etc
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  data        JSONB,
  read        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── INDEXES ─────────────────────────────────────────────────────────────────

CREATE INDEX idx_problems_domain ON problems(domain);
CREATE INDEX idx_problems_status ON problems(status);
CREATE INDEX idx_problems_severity ON problems(severity_score DESC);
CREATE INDEX idx_problems_neglect ON problems(neglect_score DESC);
CREATE INDEX idx_sub_problems_problem_id ON sub_problems(problem_id);
CREATE INDEX idx_sub_problems_status ON sub_problems(status);
CREATE INDEX idx_candidate_matches_user_id ON candidate_matches(user_id);
CREATE INDEX idx_candidate_matches_problem_id ON candidate_matches(problem_id);
CREATE INDEX idx_candidate_matches_status ON candidate_matches(status);
CREATE INDEX idx_candidate_matches_composite ON candidate_matches(composite_score DESC);
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read) WHERE read = FALSE;
CREATE INDEX idx_user_profiles_clerk ON user_profiles(clerk_user_id);
CREATE INDEX idx_user_profiles_behavioral ON user_profiles(behavioral_score DESC);

-- Full-text search on problems
CREATE INDEX idx_problems_fts ON problems
  USING gin(to_tsvector('english', title || ' ' || description));

-- ─── UPDATED_AT TRIGGER ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_problems_updated_at
  BEFORE UPDATE ON problems
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_sub_problems_updated_at
  BEFORE UPDATE ON sub_problems
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_teams_updated_at
  BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE verified_outputs ENABLE ROW LEVEL SECURITY;

-- Public read on problems and sub_problems (the atlas is public)
CREATE POLICY "problems_public_read" ON problems FOR SELECT USING (true);
CREATE POLICY "sub_problems_public_read" ON sub_problems FOR SELECT USING (true);

-- Users can read all profiles (needed for team display)
CREATE POLICY "profiles_public_read" ON user_profiles FOR SELECT USING (true);

-- Users can only update their own profile
CREATE POLICY "profiles_own_write" ON user_profiles
  FOR ALL USING (clerk_user_id = current_setting('app.clerk_user_id', true));

-- Matches: users can see their own
CREATE POLICY "matches_own_read" ON candidate_matches
  FOR SELECT USING (
    user_id IN (
      SELECT id FROM user_profiles
      WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
    )
  );

-- Notifications: own only
CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (
    user_id IN (
      SELECT id FROM user_profiles
      WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
    )
  );

-- Teams: members can see their teams
CREATE POLICY "teams_member_read" ON teams
  FOR SELECT USING (
    id IN (
      SELECT team_id FROM team_members
      WHERE user_id IN (
        SELECT id FROM user_profiles
        WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
      )
    )
  );

-- Service role bypasses RLS (for background jobs)
-- Note: use SUPABASE_SERVICE_ROLE_KEY in server-side code, not anon key
