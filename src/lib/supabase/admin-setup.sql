-- ─── Make a user an admin ────────────────────────────────────────────────────
-- Run this in Supabase SQL Editor after you've completed onboarding.
-- Replace 'your@email.com' with your actual email.

UPDATE user_profiles
SET role = 'admin'
WHERE email = 'your@email.com';

-- Verify it worked
SELECT id, name, email, role FROM user_profiles WHERE role = 'admin';


-- ─── Add 'rejected' to problem status (optional quality-of-life) ──────────────
-- If you want to cleanly reject problems instead of repurposing 'resolved':

ALTER TYPE problem_status ADD VALUE IF NOT EXISTS 'rejected';


-- ─── Useful admin queries ──────────────────────────────────────────────────────

-- See all problems and their current status
SELECT id, title, domain, status, severity_score, neglect_score, created_at
FROM problems
ORDER BY created_at DESC;

-- See all users and their embedding status
SELECT name, email, role, behavioral_score, embedding_id IS NOT NULL as embedded, created_at
FROM user_profiles
ORDER BY created_at DESC;

-- See all match runs with outcomes
SELECT
  mr.id,
  p.title as problem,
  mr.candidates_found,
  mr.teams_proposed,
  mr.run_duration_ms,
  mr.error,
  mr.created_at
FROM match_runs mr
JOIN problems p ON p.id = mr.problem_id
ORDER BY mr.created_at DESC;

-- See all teams and their members
SELECT
  t.id,
  p.title as problem,
  t.status,
  t.coverage_score,
  t.composite_score,
  t.formed_at,
  COUNT(tm.user_id) as member_count
FROM teams t
JOIN problems p ON p.id = t.problem_id
LEFT JOIN team_members tm ON tm.team_id = t.id
GROUP BY t.id, p.title
ORDER BY t.created_at DESC;

-- Find users with low behavioral scores (might need attention)
SELECT name, email, behavioral_score, response_rate, completion_rate
FROM user_profiles
WHERE behavioral_score < 0.4
ORDER BY behavioral_score ASC;

-- Check which problems have no candidates after a match run
SELECT p.title, p.domain, p.status, mr.candidates_found, mr.created_at
FROM problems p
JOIN match_runs mr ON mr.problem_id = p.id
WHERE mr.candidates_found = 0
ORDER BY mr.created_at DESC;
