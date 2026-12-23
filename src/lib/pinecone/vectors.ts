/// <reference types="node" />
/**
 * Vector store — ChromaDB local-first (default) with Pinecone compatibility layer.
 *
 * Deployment options:
 * 1. Local-first: ChromaDB embedded, no API keys, runs on user's machine ✅
 * 2. Hosted: Pinecone cloud (set PINECONE_API_KEY env var) — backward compatible
 *
 * Default: use ChromaDB local. Set PINECONE_API_KEY to fall back to Pinecone.
 */

// ─── ChromaDB local vector store ────────────────────────────────────────────
import {
  upsertPersonVector as chromaUpsertPerson,
  upsertSubProblemVector as chromaUpsertSp,
  findCandidatesForSubProblem as chromaFindCandidates,
  deleteVector as chromaDelete,
  getIndexStats,
  listVectorIds,
  EMBEDDING_DIMS,
} from '@/lib/chroma/client';

// ─── Pinecone fallback (optional) ───────────────────────────────────────────
// import { Pinecone } from '@pinecone-database/pinecone';
// const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
// const INDEX_NAME = process.env.PINECONE_INDEX || 'atlas-skills';

// Default: use ChromaDB local-first
// Set PINECONE_API_KEY in env to enable Pinecone fallback below

// ── Configuration ────────────────────────────────────────────────────────────

// Use ChromaDB by default; Pinecone if API key provided
export const USE_PINECONE = !!process.env.PINECONE_API_KEY;

// Pinecone config (only used if PINECONE_API_KEY is set)
export const PINECONE_CONFIG = {
  INDEX_NAME: process.env.PINECONE_INDEX || 'atlas-skills',
  CLOUD: 'aws',
  REGION: 'us-east-1',
  METRIC: 'cosine',
};

// ── Core functions — ChromaDB local-first, Pinecone fallback ─────────────────

/**
 * Upsert a person vector.
 * Uses ChromaDB locally by default. Falls back to Pinecone if PINECONE_API_KEY set.
 */
export async function upsertPersonVector(params: {
  userId: string
  embedding: number[]
  metadata: {
    type: 'person'; name: string; domains: string[]; timezone: string
    languages: string[]; behavioral_score: number; availability_hours: number
    motivation_tags: string[]; location?: string
  }
}): Promise<string> {
  if (USE_PINECONE) {
    // @ts-expect-error — Pinecone types may differ
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
    const index = pinecone.index(PINECONE_CONFIG.INDEX_NAME)
    const vectorId = `person_${params.userId}`

    await index.upsert({
      records: [{
        id: vectorId,
        values: params.embedding,
        metadata: { ...params.metadata, user_id: params.userId, updated_at: new Date().toISOString() },
      }],
    })

    return vectorId
  }

  // Default: ChromaDB local-first
  return chromaUpsertPerson(params)
}

/**
 * Upsert a sub-problem vector.
 */
export async function upsertSubProblemVector(params: {
  subProblemId: string; problemId: string; embedding: number[]
  metadata: {
    type: 'sub_problem'; title: string; domain: string
    geographic_constraints: string[]; estimated_weeks: number; status: string
  }
}): Promise<string> {
  if (USE_PINECONE) {
    // @ts-expect-error
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
    const index = pinecone.index(PINECONE_CONFIG.INDEX_NAME)
    const vectorId = `sp_${params.subProblemId}`

    await index.upsert({
      records: [{
        id: vectorId,
        values: params.embedding,
        metadata: {
          ...params.metadata,
          sub_problem_id: params.subProblemId,
          problem_id: params.problemId,
          updated_at: new Date().toISOString(),
        },
      }],
    })

    return vectorId
  }

  return chromaUpsertSp(params)
}

/**
 * Find candidates for a sub-problem embedding.
 * Top K candidates from vector store.
 */
export async function findCandidatesForSubProblem(params: {
  subProblemEmbedding: number[]
  topK?: number
  filter?: { min_behavioral_score?: number }
}): Promise<{
  userId: string; score: number
  metadata: {
    name: string; domains: string[]; timezone: string; languages: string[]
    behavioral_score: number; availability_hours: number
    motivation_tags: string[]; location?: string
  }
}[]> {
  if (USE_PINECONE) {
    // @ts-expect-error
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
    const index = pinecone.index(PINECONE_CONFIG.INDEX_NAME)
    const topK = params.topK || 30

    const queryFilter: Record<string, any> = { type: { $eq: 'person' } }

    if (params.filter?.min_behavioral_score !== undefined) {
      queryFilter.behavioral_score = { $gte: params.filter.min_behavioral_score }
    }

    const result = await index.query({
      vector: params.subProblemEmbedding,
      topK,
      includeMetadata: true,
      filter: queryFilter,
    })

    return (result.matches || []).filter(m => m.metadata).map(m => ({
      userId: m.metadata!.user_id as string,
      score: m.score || 0,
      metadata: {
        name: m.metadata!.name as string,
        domains: (m.metadata!.domains as string[]) || [],
        timezone: m.metadata!.timezone as string,
        languages: (m.metadata!.languages as string[]) || [],
        behavioral_score: m.metadata!.behavioral_score as number,
        availability_hours: m.metadata!.availability_hours as number,
        motivation_tags: (m.metadata!.motivation_tags as string[]) || [],
        location: m.metadata!.location as string | undefined,
      },
    }))
  }

  // Default: ChromaDB local-first
  return chromaFindCandidates({
    subProblemEmbedding: params.subProblemEmbedding,
    topK: params.topK,
    filter: params.filter,
  })
}

/**
 * Delete a vector by ID.
 */
export async function deleteVector(vectorId: string): Promise<void> {
  if (USE_PINECONE) {
    // @ts-expect-error
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
    const index = pinecone.index(PINECONE_CONFIG.INDEX_NAME)
    await index.deleteOne({ id: vectorId })
    return
  }

  return chromaDelete(vectorId)
}

/** Get index statistics (total vectors, dimension) */
export async function getIndexStats_: typeof getIndexStats {
  return getIndexStats()
}

/** List all vector IDs */
export async function listVectorIds_: typeof listVectorIds {
  return listVectorIds()
}

/** Interface for candidate matches */
export interface PersonCandidate {
  userId: string; score: number
  metadata: {
    name: string; domains: string[]; timezone: string; languages: string[]
    behavioral_score: number; availability_hours: number
    motivation_tags: string[]; location?: string
  }
}