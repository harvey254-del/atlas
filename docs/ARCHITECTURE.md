# Atlas — Architecture Guide

This document is for any developer who needs to understand, modify, or extend Atlas.
Read this before touching any code.

---

## What Atlas does

Atlas matches human expertise to unsolved global problems. It decomposes problems
into precise sub-challenges using AI, embeds both problems and people into a shared
vector space, then assembles optimal teams using a constraint satisfaction algorithm.

---

## The three core systems

### 1. Problem decomposition (`src/lib/anthropic/decompose.ts`)
When a problem is posted, Claude converts it into a dependency graph of 3–7
sub-problems. Each node has:
- Required skill set (task descriptions, not job titles)
- A verifiable success criterion
- Dependency links to upstream nodes
- Geographic constraints

This is the most important prompt in the system. Temperature is set to 0 for
deterministic output. Output is strict JSON — any change to the schema must be
reflected in both the prompt and the Supabase schema.

### 2. Embedding engine (`src/lib/openai/embed.ts` + `src/lib/pinecone/vectors.ts`)
People and sub-problems are converted to 3072-dimensional vectors using
`text-embedding-3-large`. Both live in the same Pinecone index (`atlas-skills`),
separated by metadata (`type: 'person'` vs `type: 'sub_problem'`).

The quality of the embedding text determines match quality. See `buildPersonEmbeddingText`
and `buildSubProblemEmbeddingText` — these are the second most important functions.

### 3. Match engine (`src/lib/match/engine.ts`)
Three stages:
1. **Vector retrieval** — Pinecone ANN search returns top 30 candidates per sub-problem
2. **Constraint scoring** — behavioral score, timezone overlap, language match, availability
3. **Team assembly** — greedy coverage algorithm finds the team that covers all nodes
   with minimum redundancy across three progressive passes

The algorithm is O(n³) in the worst case but bounded by the candidate pool size (30).
At 100k+ users, replace the greedy algorithm with OR-Tools constraint solver.

---

## Data flow

```
User posts problem
  → POST /api/problems
    → createProblem() [db/queries.ts]
    → inngest.send('atlas/problem.submitted')
      → decomposeProblemJob [inngest/jobs.ts]
        → decomposeProblem() [anthropic/decompose.ts]
        → createSubProblems() [db/queries.ts]
        → embedText() per sub-problem [openai/embed.ts]
        → upsertSubProblemVector() [pinecone/vectors.ts]
        → inngest.send('atlas/problem.ready-for-matching')
          → runMatchingJob [inngest/jobs.ts]
            → assembleTeams() [match/engine.ts]
            → upsertMatch() per candidate [db/queries.ts]
            → createNotification() [db/queries.ts]
            → sendMatchInvitation() [resend/emails.ts]

User completes onboarding
  → POST /api/profile
    → createProfile() [db/queries.ts]
    → inngest.send('atlas/user.profile-updated')
      → embedUserProfileJob [inngest/jobs.ts]
        → embedText() [openai/embed.ts]
        → upsertPersonVector() [pinecone/vectors.ts]

User accepts match
  → PATCH /api/matches/[userId]/[subProblemId]
    → updateMatchStatus() [db/queries.ts]
    → if all accepted: activateTeam() + addTeamMembers() [db/queries.ts]

Sprint ends
  → User rates teammates at /teams/[teamId]/rate
    → POST /api/teams/[teamId]/ratings
      → submitPeerRating() per member [db/queries.ts]
      → inngest.send('atlas/team.ratings-submitted') per rated user
        → updateBehavioralScoreJob [inngest/jobs.ts]
          → recomputes behavioral_score from peer ratings
          → triggers re-embedding via profile-updated event
```

---

## File structure

```
src/
├── app/                          Next.js App Router pages + API routes
│   ├── api/
│   │   ├── inngest/              Background job handler
│   │   ├── matches/              Accept/decline match invitations
│   │   ├── problems/             Browse + submit problems
│   │   ├── profile/              Create + update user profiles
│   │   └── teams/                Team members + peer ratings
│   ├── dashboard/                Operator console (matches, teams, signals)
│   ├── onboarding/               4-step skills profile builder
│   ├── problems/                 Problem atlas + detail pages
│   ├── profile/edit/             Profile update form
│   ├── teams/[teamId]/rate/      Peer rating flow
│   └── sign-in/ sign-up/        Clerk auth pages
│
├── constants/
│   └── index.ts                  ALL magic values — scores, models, routes, events
│                                 Change a threshold here, nowhere else.
│
├── hooks/
│   └── useRealtime.ts            Supabase realtime subscriptions
│                                 Matches, notifications, problem status
│
├── lib/
│   ├── anthropic/decompose.ts    Problem decomposition + match explanations
│   ├── db/queries.ts             ALL database queries — never query Supabase directly
│   │                             from a page or API route. Always go through here.
│   ├── inngest/jobs.ts           4 background jobs (decompose, match, embed, score)
│   ├── match/engine.ts           Team assembly algorithm
│   ├── openai/embed.ts           Embedding text construction + OpenAI calls
│   ├── pinecone/vectors.ts       Vector upsert + ANN query
│   ├── resend/emails.ts          All transactional email templates
│   └── supabase/
│       ├── client.ts             Browser + admin Supabase clients
│       └── schema.sql            Complete DB schema — source of truth for DB
│
├── types/index.ts                TypeScript types for all domain entities
│
└── lib/utils/
    ├── errors.ts                 Error classes + API response helpers
    └── validation.ts             All Zod schemas — one place for all input validation
```

---

## Rules for new code

**1. Never query Supabase directly from a page or API route.**
All DB access goes through `src/lib/db/queries.ts`. If you need a new query, add it
there. This gives you one place to add caching, logging, and testing.

**2. Never hardcode strings.**
All magic values (model names, score thresholds, event names, route paths) live in
`src/constants/index.ts`. Import from there.

**3. All API routes use the error helpers.**
Wrap handlers with `apiHandler()` from `src/lib/utils/errors.ts`. Never write raw
try/catch in a route.

**4. All validation uses the schemas.**
Input validation goes through Zod schemas in `src/lib/utils/validation.ts`. No
inline schema definitions in routes.

**5. Background jobs are the only place that calls AI APIs.**
Never call Claude or OpenAI directly from an API route. Fire an Inngest event instead.
This makes the system resilient — if the AI call fails, Inngest retries it.

---

## Environment variables

See `.env.local` in the project root. All required variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client-side key (RLS enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side key (bypasses RLS) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk public key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `ANTHROPIC_API_KEY` | Claude API — decomposition + explanations |
| `OPENAI_API_KEY` | OpenAI API — embeddings only |
| `PINECONE_API_KEY` | Pinecone vector store |
| `PINECONE_INDEX` | Pinecone index name (default: `atlas-skills`) |
| `RESEND_API_KEY` | Resend transactional email |
| `RESEND_FROM_EMAIL` | From address for emails |
| `INNGEST_EVENT_KEY` | Inngest event publishing |
| `INNGEST_SIGNING_KEY` | Inngest webhook verification |
| `NEXT_PUBLIC_APP_URL` | App base URL (http://localhost:3000 locally) |

---

## Scaling notes

The current architecture handles ~50k users and ~10k problems comfortably.

**Bottlenecks to address at scale:**

| Issue | Threshold | Solution |
|---|---|---|
| Greedy team assembly | ~50k users | Replace with OR-Tools constraint solver |
| OpenAI embeddings | Cost at scale | Fine-tune open-source model (nomic-embed or E5) |
| Pinecone free tier | 100k vectors | Upgrade to Standard or self-host Weaviate |
| No query caching | High traffic | Add Redis in front of `db/queries.ts` |
| Single match run per problem | Many users joining | Add weekly re-run cron job |

None of these are urgent. The architecture supports all of them without restructuring.

---

## Running locally

```bash
# Terminal 1 — app server
npm run dev

# Terminal 2 — background jobs
npx inngest-cli@latest dev

# Then sync Inngest at http://localhost:8288
# Apps → Sync → http://localhost:3000/api/inngest
```
