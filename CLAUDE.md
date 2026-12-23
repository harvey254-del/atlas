# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository — **Local-First Edition**.

## Goal

Make Atlas accessible without requiring API keys or hosted services. This clone replaces all external dependencies (OpenAI, Pinecone, Clerk, Inngest) with local, self-hosted alternatives so users can run the entire system on their own machine.

## Quick Start — Local-First (no API keys)

```bash
# 1. Install dependencies
npm install

# 2. Start ChromaDB (vector store)
# Option A: Docker
docker run -p 8000:8000 chromadb/chroma

# Option B: npm (if chromadb package available)
# npm install chromadb
# Then: npx chroma or start the ChromaDB process

# 3. Initialize the ChromaDB collection (run once)
node -e "
const { ChromaClient } = require('chromadb');
const client = new ChromaClient({ path: './chroma' });
const collection = client.getOrCreateCollection({
  name: 'atlas-skills',
  metadata: { dims: 384 }
});
console.log('ChromaDB collection ready: atlas-skills (384 dim)');
"

# 4. Run the development server
npm run dev
```

## Local-First Architecture

### 1. Embeddings — `src/lib/local/embed-local.ts`
- **Model**: `all-MiniLM-L6-v2` (384 dimensions)
- **No API key needed** — runs sentence-transformers on user's machine
- **Replace** `src/lib/openai/embed.ts` imports with this module
- **Install**: `pip install sentence-transformers` or use HuggingFace transformers

### 2. Vector Store — `src/lib/chroma/client.ts`
- **ChromaDB** embedded, no API keys
- **Docker**: `docker run -p 8000:8000 chromadb/chroma`
- **Replace** `src/lib/pinecone/vectors.ts` imports with this module
- **Collections**: `atlas-skills` (384-dim vectors for people + sub-problems)

### 3. Authentication — Supabase Auth (free) or simple email/password
- **Uses** existing `src/lib/supabase/client.ts` pattern
- **No Clerk paid tiers** — free Supabase project URL + anon key
- **Signup/sign-in**: `/sign-in`, `/sign-up` routes already in app
- **Alternative**: plain email/password without any BaaS

### 4. Problem Decomposition — Anthropic Claude API (optional)
- **Kept as-is** for v1 — users who want decomposition set `ANTHROPIC_API_KEY`
- **For zero-API-key**: remove decomposition, use manual sub-problem input
- **Documented** in `src/constants/index.ts` — `ANTHROPIC_API_KEY` env var control

### 5. Background Jobs — Inngest replaced by manual/simple cron
- **Original**: 4 Inngest jobs (decompose, match, embed, score)
- **Local-first**: Run scripts manually or add simple node cron
- **See** `scripts/local/` for suggested replacement scripts

## Directory Structure — Key Changes

```
src/lib/
├── local/              ← New: local embeddings (sentence-transformers)
│   └── embed-local.ts
├── chroma/             ← New: ChromaDB vector store
│   └── client.ts
├── openai/             ← Modified: fallback to local, OpenAI optional
│   └── embed.ts
├── pinecone/           ← Modified: ChromaDB default, Pinecone optional
│   └── vectors.ts
├── supabase/           ← Unchanged: Supabase Auth + DB client
│   └── client.ts
├── match/              ← Updated: uses vector store interface
│   └── engine.ts
├── anthropic/          ← Optional: Claude decomposition (API key required)
│   └── decompose.ts
└── constants/          ← Updated: LOCAL_EMBEDDING_CONFIG, PINECONE_CONFIG
    └── index.ts
```

## Deployment — Three Modes

### Mode A: Fully Local (recommended for open-source)
```
- Embeddings: all-MiniLM-L6-v2 local (no API key)
- Vector store: ChromaDB local/Docker (no API key)
- Auth: Supabase free tier (no paid tiers)
- Decomposition: Manual input or disabled
- Jobs: Run scripts manually
```
**Zero cost, zero API keys, runs on developer's laptop.**

### Mode B: Hybrid (local embeddings + Pinecone vectors)
```
- Embeddings: all-MiniLM-L6-v2 local
- Vector store: Pinecone cloud (set PINECONE_API_KEY)
- Auth: Supabase free tier
- Decomposition: Anthropic API (set ANTHROPIC_API_KEY)
```
**Free embeddings, paid vector storage if scale required.**

### Mode C: Fully Hosted (original Atlas)
```
- Embeddings: text-embedding-3-large (OpenAI, paid)
- Vector store: Pinecone cloud (paid)
- Auth: Clerk (paid tiers)
- Decomposition: Claude 5.6 (Anthropic API, paid)
- Jobs: Inngest (free tier, then paid)
```
**Original experience — all API keys required.**

## Development Commands

```bash
npm run dev          # Start Next.js dev server
npm run build        # Build for production
npm run lint         # Lint (if configured)
```

## Local Development — Step by Step

1. **Clone** this repo (you're here!)
2. `npm install`
3. Start ChromaDB:
   - `docker run -p 8000:8000 chromadb/chroma` 
   - OR install chromadb: `npm install chromadb` then start it
4. Set env vars (`.env.local`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   # NO ANTHROPIC_API_KEY needed for v1 local-first
   # NO PINECONE_API_KEY needed — ChromaDB used by default
   # NO OPENAI_API_KEY needed — local embeddings used by default
   ```
5. Run `npm run dev`
6. Visit `http://localhost:3000`
7. Sign up / sign in via Supabase Auth

## Contributing — Adding New Local Models

To add a different sentence-transformers model:

1. Update `src/lib/local/embed-local.ts` — change `MODEL_NAME` and `EMBEDDING_DIMS`
2. Update `src/constants/index.ts` — update `LOCAL_EMBEDDING_CONFIG`
3. Test: `node -e "import('./src/lib/local/embed-local').then(m => console.log(m.EMBEDDING_CONFIG))"`

To add OpenAI fallback:

1. Uncomment OpenAI functions in `src/lib/openai/embed.ts`
2. Set `OPENAI_API_KEY` in `.env.local`
3. The module auto-switches based on env var presence

## License

MIT — see `LICENSE` file. Generated content (embeddings, matches) belongs to users who run the system.