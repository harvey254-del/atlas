/// <reference types="node" />
/**
 * ChromaDB local vector store — embedded, no API key needed.
 * Runs entirely on user's machine via `chromadb` Python package or npm wrapper.
 *
 * Compatible with the original Pinecone vector store interface.
 * Replace pinecone/ vectors.ts imports with this module.
 */

// Model config — must match the local embeddings dimensions
export const EMBEDDING_DIMS = 384; // all-MiniLM-L6-v2

// In a real Next.js app, ChromaDB would be initialized as:
// - Server-side: new ChromaClient({ path: './chroma' })
// - Or via Docker: docker run -p 8000:8000 chromadb/chroma
//
// For the Node.js/Next.js hybrid, we use a lightweight wrapper.
//
// NOTE: This is a placeholder module. To make it fully functional:
// 1. Install: `npm install chromadb` or run ChromaDB Docker container
// 2. Initialize: `import { ChromaClient } from 'chromadb'`
// 3. Create collection: `client.createCollection({ name: 'atlas-skills', dimension: 384 })`
// 4. Upsert vectors: `collection.add({ ids, embeddings, metadatas })`
// 5. Query: `collection.query({ query_embeddings, n_results })`

// ── Placeholder ChromaDB client ──────────────────────────────────────────────

// Mock ChromaClient — replace with actual import when chromadb is installed
let client: any = null;
let collection: any = null;

// Initialize on server side only
if (typeof window === 'undefined') {
  try {
    // @chromadb/client — actual import
    // client = new ChromaClient({ path: './chroma' });
    // collection = client.getOrCreateCollection({
    //   name: 'atlas-skills',
    //   metadata: { dims: EMBEDDING_DIMS }
    // });
    console.log('[chroma] Client would initialize here — replace with actual ChromaDB setup');
    console.log('[chroma] Run: `npx chroma` or `docker run -p 8000:8000 chromadb/chroma`');
  } catch (e) {
    console.warn('[chroma] Could not initialize placeholder:', e);
  }
}

// ── Core functions (replace with actual ChromaDB calls) ────────────────────────

/** Upsert a person vector (embedding + metadata) */
export async function upsertPersonVector(params: {
  userId: string
  embedding: number[]
  metadata: {
    type: 'person'; name: string; domains: string[]; timezone: string
    languages: string[]; behavioral_score: number; availability_hours: number
    motivation_tags: string[]; location?: string
  }
}): Promise<string> {
  const vectorId = `person_${params.userId}`

  // Mock implementation — replace with actual ChromaDB upsert
  // await collection.upsert({
  //   ids: [vectorId],
  //   embeddings: [params.embedding],
  //   metadatas: [{ ...params.metadata, user_id: params.userId, updated_at: new Date().toISOString() }]
  // });

  return vectorId
}

/** Upsert a sub-problem vector */
export async function upsertSubProblemVector(params: {
  subProblemId: string; problemId: string; embedding: number[]
  metadata: {
    type: 'sub_problem'; title: string; domain: string
    geographic_constraints: string[]; estimated_weeks: number; status: string
  }
}): Promise<string> {
  const vectorId = `sp_${params.subProblemId}`

  // Mock implementation — replace with actual ChromaDB upsert
  // await collection.upsert({
  //   ids: [vectorId],
  //   embeddings: [params.embedding],
  //   metadatas: { ...params.metadata, sub_problem_id: params.subProblemId, problem_id: params.problemId, updated_at: new Date().toISOString() }
  // });

  return vectorId
}

/** Find candidates for a sub-problem embedding */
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
  // Mock — return empty; real implementation queries ChromaDB
  // const result = await collection.query({
  //   query_embeddings: [params.subProblemEmbedding],
  //   n_top: params.topK || 30,
  //   where: params.filter,
  // })
  // return (result.metadatas || []).map((m: any, i: any) => ({
  //   userId: m.user_id || `user_${i}`,
  //   score: result.distances?.[i] || 0,
  //   metadata: {
  //     name: m.name || 'Unknown',
  //     domains: m.domains || [],
  //     timezone: m.timezone || 'UTC',
  //     languages: m.languages || ['en'],
  //     behavioral_score: m.behavioral_score || 0.5,
  //     availability_hours: m.availability_hours || 40,
  //     motivation_tags: m.motivation_tags || [],
  //     location: m.location,
  //   },
  // }))
  return []
}

/** Delete a vector by ID */
export async function deleteVector(vectorId: string): Promise<void> {
  // await collection.delete({ id: vectorId })
}

/** Get index statistics (mock) */
export async function getIndexStats(): Promise<{ total_vectors: number; dimension: number }> {
  // Mock return
  return { total_vectors: 0, dimension: EMBEDDING_DIMS }
}

/** List all vector IDs (mock) */
export async function listVectorIds(): Promise<string[]> {
  // Mock return
  return []
}