# Atlas — Local-First Edition

A version of Atlas that runs entirely on your machine — no API keys, no hosted services, no subscription required.

## 🎯 Goal

Make "match human expertise to unsolved problems" accessible to everyone. This clone replaces all external dependencies with local, self-hosted alternatives:

- **Embeddings**: sentence-transformers locally (no OpenAI cost)
- **Vector store**: ChromaDB embedded (no Pinecone account)
- **Auth**: Supabase free tier (no Clerk paid tiers)
- **Decomposition**: Optional Claude API, or manual input for v1

## 🚀 Quick Start — Zero API Keys

```bash
# 1. Install
npm install

# 2. Start ChromaDB (vector store)
# Option A: Docker (recommended)
docker run -p 8000:8000 chromadb/chroma

# Option B: npm
# npm install chromadb
# Then start ChromaDB: npx chroma or see chromadb docs

# 3. Initialize Supabase (auth + database free tier)
#   - Go to https://supabase.com and create a free project
#   - Copy the URL + anon key
#   - Create .env.local with:
cat > .env.local << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EOF

# 4. Run dev server
npm run dev

# 5. Visit http://localhost:3000 and sign up / sign in
```

## 📦 What's Included

| Component | Local-First Replacement | Cost |
|-----------|----------------------|------|
| **Embeddings** | `all-MiniLM-L6-v2` via sentence-transformers | $0 (runs on your CPU) |
| **Vector store** | ChromaDB (embedded or Docker) | $0 (free, on your machine) |
| **Auth** | Supabase Auth (free tier) | $0 (free tier: ~50k MAU) |
| **Decomposition** | Claude API (optional, `ANTHROPIC_API_KEY`) or manual | $0 or per-use |
| **Background jobs** | Manual scripts or simple cron | $0 |
| **Original Atlas** | Pinecone + OpenAI + Clerk + Inngest | Paid API keys |

## 🏗️ Architecture (Local-First)

```
src/
├── app/                Next.js App Router (unchanged)
├── lib/
│   ├── local/          ← New: sentence-transformers embeddings
│   │   └── embed-local.ts
│   ├── chroma/         ← New: ChromaDB vector store
│   │   └── client.ts
│   ├── openai/         ← Modified: local-first default, OpenAI fallback
│   │   └── embed.ts
│   ├── pinecone/       ← Modified: ChromaDB default, Pinecone optional
│   │   └── vectors.ts
│   ├── supabase/       ← Unchanged: Supabase Auth + DB
│   │   └── client.ts
│   ├── match/          ← Updated: uses vector store interface
│   │   └── engine.ts
│   └── constants/      ← Updated: LOCAL_EMBEDDING_CONFIG, PINECONE_CONFIG
│       └── index.ts
├── types/              TypeScript types (portable, no API dependencies)
└── constants/          All magic values, now with local-first options
```

## 🛠️ Local-First Details

### Embeddings — `src/lib/local/embed-local.ts`

- **Model**: `all-MiniLM-L6-v2` — 384 dimensions, ~80MB, fast, good quality
- **Runs anywhere** — Node.js, browser, or user's machine
- **Install**: `pip install sentence-transformers` or `npm install @huggingface/transformers`
- **Usage**: `await localEmbed(text)` — returns 384-dim vector
- **Batch**: `await localEmbedBatch(texts)` — multiple texts at once

**Alternative models** (change `MODEL_NAME` in `embed-local.ts`):
- `nomic-embed-text` — 768 dim, competitive quality
- `BAAI/bge-small-en-v1.5` — 384 dim, lightweight

### Vector Store — `src/lib/chroma/client.ts`

- **ChromaDB** — embedded vector database, no API keys needed
- **Docker**: `docker run -p 8000:8000 chromadb/chroma`
- **Collection**: `atlas-skills` (384-dim vectors for people + sub-problems)
- **Operations**: upsert people, upsert sub-problems, query candidates, delete vectors

### Auth — Supabase (free, included)

- **Supabase project**: free tier, ~50k monthly active users
- **Auth**: email/password + social logins (Google, GitHub, etc.)
- **Database**: PostgreSQL included, RLS (row-level security)
- **Realtime**: Subscribe to changes (matches, ratings, profile updates)
- **Setup**: 
  1. Go to https://supabase.com → New Project
  2. Copy `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  3. Add to `.env.local`

**No Clerk, no paid tiers, full auth flow works out of the box.**

### Decomposition — Optional Claude API

- **v1 local-first**: Disable decomposition, ask users to input sub-problems manually
- **With API key**: Set `ANTHROPIC_API_KEY` in `.env.local` — original decomposition works
- **Without API key**: Users paste problem → manually enter 3–7 sub-problems with skills + success criteria

### Background Jobs — Simple scripts instead of Inngest

- **Original**: 4 Inngest jobs (decompose, match, embed, score) for reliability + retries
- **Local-first**: 
  - Embeddings: run once when needed, no retries needed (local, fast)
  - Matching: run on-demand via API route or manual trigger
  - Ratings: store in Supabase, update behavioral scores manually or via simple cron
- **Suggested**: Add `scripts/local/` with simple Node scripts for common workflows

## 🚦 Deployment Modes

### Mode A: Fully Local (this clone's focus)
```
Embeddings:   all-MiniLM-L6-v2 local (no API key)
Vector store: ChromaDB local/Docker (no API key)
Auth:         Supabase free tier (no paid tiers)
Decomposition: Manual input or disabled
Jobs:         Run scripts manually
```
**Zero cost, zero API keys, runs on developer's laptop. ✅**

### Mode B: Hybrid (local embeddings + Pinecone vectors)
```
Embeddings:   all-MiniLM-L6-v2 local
Vector store: Pinecone cloud (set PINECONE_API_KEY)
Auth:         Supabase free tier
Decomposition: Anthropic API (set ANTHROPIC_API_KEY)
```
**Free embeddings, Pinecone for scale if needed.**

### Mode C: Fully Hosted (original Atlas)
```
Embeddings:   text-embedding-3-large (OpenAI, paid)
Vector store: Pinecone cloud (paid)
Auth:         Clerk (paid tiers)
Decomposition: Claude 5.6 (Anthropic API, paid)
Jobs:         Inngest (free tier, then paid)
```
**Original experience — all API keys required.**

## 📋 Development Commands

```bash
npm run dev          # Start Next.js dev server (local-first)
npm run build        # Build for production
npm run lint         # Lint (if configured)
npm run db:push      # Push Supabase schema (if using Supabase)
```

## 🌍 Running Fully Local (no .env needed beyond Supabase)

1. `npm install`
2. Start ChromaDB: `docker run -p 8000:8000 chromadb/chroma`
3. Create Supabase project, add `.env.local` (URL + anon key only)
4. `npm run dev`
5. Visit `http://localhost:3000`

**No other API keys required.** The system works entirely locally.

## 📄 License

MIT — see `LICENSE` file. All generated content (embeddings, matches, team assignments) belongs to users who run the system. Data stays on their machine or Supabase project they control.

## 🔄 Migrating from Original Atlas

If you're moving from the original (hosted) Atlas:

1. **Embeddings**: Switch from OpenAI → `all-MiniLM-L6-v2` local
2. **Vectors**: Switch from Pinecone → ChromaDB (export/import possible via JSON)
3. **Auth**: Move from Clerk → Supabase (supabase/migrations/ has schema)
4. **Decomposition**: Either keep `ANTHROPIC_API_KEY` or use manual sub-problem input
5. **Jobs**: Replace Inngest cron with simple Node scripts or manual triggers

The TypeScript types in `src/types/` are portable — no API-dependent imports, so they work in both modes.