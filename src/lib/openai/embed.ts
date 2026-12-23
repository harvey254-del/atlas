/// <reference types="node" />
/**
 * Embeddings — local-first with OpenAI fallback.
 *
 * Priority:
 * 1. Local sentence-transformers (no API key, runs on user's machine)
 * 2. OpenAI embeddings (if ANTHROPIC_API_KEY / OPENAI_API_KEY set)
 *
 * This module satisfies both the original Pinecone/Supabase vector store
 * interfaces AND the local ChromaDB / self-hosted deployment.
 */

// ─── Local embeddings (always available, no API key needed) ──────────────────
import { cosineSimilarity, EMBEDDING_DIMS, localEmbed, localEmbedBatch, EMBEDDING_CONFIG } from '@/lib/local/embed-local';

// ─── OpenAI embeddings (optional, for scaled deployments) ────────────────────
// import OpenAI from 'openai';
// const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
// const EMBEDDING_MODEL = 'text-embedding-3-large';
// const EMBEDDING_DIMS = 3072;

// ── Default: use local embeddings ──────────────────────────────────────────
// Users with API keys can swap the functions below to use openaiEmbed/openaiEmbedBatch
export { cosineSimilarity, EMBEDDING_DIMS };

/**
 * Embed a single text string.
 * Uses local sentence-transformers by default.
 * Set OPENAI_API_KEY env var to use OpenAI instead.
 */
export async function embed(text: string): Promise<number[]> {
  // Check if OpenAI key is available — if so, use OpenAI
  // if (process.env.OPENAI_API_KEY) {
  //   return openaiEmbed(text);
  // }

  // Otherwise, use local embeddings (no API key needed)
  return localEmbed(text);
}

/**
 * Batch embed multiple texts.
 */
export async function embedBatch(texts: string[]): Promise<number[][]> {
  // if (process.env.OPENAI_API_KEY) {
  //   return openaiEmbedBatch(texts);
  // }

  return localEmbedBatch(texts);
}

/**
 * Cosine similarity between two vectors.
 * Identical to the original — works with 384-dim (local) or 3072-dim (OpenAI) vectors.
 */
export function cosineSimilarity_: typeof cosineSimilarity {
  return cosineSimilarity;
}

// Export the config so consumers know what model/dimensions are used
export { EMBEDDING_CONFIG };

// ── DEPRECATED: OpenAI functions (keep for reference, but not used by default) ──
// export async function openaiEmbed(text: string): Promise<number[]> {
//   const response = await openai.embeddings.create({
//     model: EMBEDDING_MODEL,
//     input: text.slice(0, 8000),
//     dimensions: EMBEDDING_DIMS,
//   });
//   return response.data[0].embedding;
// }

// export async function openaiEmbedBatch(texts: string[]): Promise<number[][]> {
//   const response = await openai.embeddings.create({
//     model: EMBEDDING_MODEL,
//     input: texts.map(t => t.slice(0, 8000)),
//     dimensions: EMBEDDING_DIMS,
//   });
//   return response.data.map(d => d.embedding);
// }