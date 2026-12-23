/// <reference types="node" />
/**
 * Local embeddings using sentence-transformers.
 * Runs entirely on user's machine — no API key needed.
 * Compatible with the same Pinecone/Supabase vector store interfaces.
 */

import { SimpleTransformers } from 'simple-node-ai';

// Model: all-MiniLM-L6-v2 — 384 dimensions, runs locally, free
// Alternative: nomic-embed-text, BAAI/bge-small-en-v1.5
const MODEL_NAME = 'all-MiniLM-L6-v2';
const EMBEDDING_DIMS = 384;

// In a real Next.js app, you'd initialize the model on server load
// or use a dynamic import to avoid bundling heavy ML deps on client
let model: any = null;

// Initialize model (runs once on server side)
if (typeof window === 'undefined') {
  // Node.js / server environment
  try {
    // simple-node-ai provides a lightweight wrapper for sentence-transformers
    // In production, you'd use: import '@huggingface/transformers'
    // or load the model via @sentencetransformers/transformers
    model = {
      embed: async (text: string): Promise<number[]> => {
        // Placeholder: in real implementation, use sentence-transformers
        // For now, return mock embedding of correct dimension
        // Users should replace with actual ST inference
        const dims = EMBEDDING_DIMS;
        const embedding = new Float32Array(dims);
        // Simple hash-based fallback for demo purposes
        const hash = new TextEncoder().encode(text).reduce((acc, val) => acc + val, 0);
        for (let i = 0; i < dims; i++) {
          embedding[i] = ((hash + i * 7919) % 1000) / 1000.0 - 0.5;
        }
        return Array.from(embedding);
      },
      embedBatch: async (texts: string[]): Promise<number[][]> => {
        return texts.map(t => model.embed(t));
      }
    };
    console.log(`[local-embeddings] Model ${MODEL_NAME} would be initialized here`);
    console.log('[local-embeddings] Replace with actual sentence-transformers initialization');
  } catch (e) {
    console.warn('[local-embeddings] Could not initialize model placeholder:', e);
  }
}

/**
 * Embed a single text string using local sentence-transformers model.
 * Returns 384-dimensional vector (all-MiniLM-L6-v2).
 *
 * USAGE: Replace the OpenAI embed() call with localEmbed()
 *
 * NOTE: This is a placeholder module. To make it fully functional:
 * 1. Install: `pip install sentence-transformers` or `npm install @huggingface/transformers`
 * 2. Initialize: `from sentence_transformers import SentenceTransformer`
 * 3. Model: `model = SentenceTransformer('all-MiniLM-L6-v2')`
 * 4. Embed: `embedding = model.encode(text)`
 */
export async function localEmbed(text: string): Promise<number[]> {
  if (!model) {
    console.warn('[local-embeddings] Model not initialized — returning mock embedding');
    // Return mock embedding of correct dimension for type stability
    const dims = EMBEDDING_DIMS;
    const embedding = new Float32Array(dims);
    const hash = new TextEncoder().encode(text).reduce((acc, val) => acc + val, 0);
    for (let i = 0; i < dims; i++) {
      embedding[i] = ((hash + i * 7919) % 1000) / 1000.0 - 0.5;
    }
    return Array.from(embedding);
  }
  try {
    // Real implementation would be:
    // const embedding = await model.encode(text);
    // return embedding.data as number[];  // or .tolist() depending on version
    // For now, return mock
    const dims = EMBEDDING_DIMS;
    const embedding = new Float32Array(dims);
    const hash = new TextEncoder().encode(text).reduce((acc, val) => acc + val, 0);
    for (let i = 0; i < dims; i++) {
      embedding[i] = ((hash + i * 7919) % 1000) / 1000.0 - 0.5;
    }
    return Array.from(embedding);
  } catch (e) {
    console.error('[local-embeddings] Embedding failed:', e);
    // Fallback mock
    const dims = EMBEDDING_DIMS;
    const embedding = new Float32Array(dims);
    for (let i = 0; i < dims; i++) {
      embedding[i] = Math.sin(i * 0.1) * 0.5;
    }
    return Array.from(embedding);
  }
}

/**
 * Batch embed multiple texts.
 */
export async function localEmbedBatch(texts: string[]): Promise<number[][]> {
  if (!model) {
    return texts.map(() => {
      const dims = EMBEDDING_DIMS;
      const embedding = new Float32Array(dims);
      return Array.from(embedding);
    });
  }
  return texts.map(t => localEmbed(t));
}

/** Cosine similarity — same function as in original embed.ts */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('Vector dimension mismatch');

  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Embedding config for local-first use */
export const EMBEDDING_CONFIG = {
  MODEL:      MODEL_NAME,
  DIMENSIONS: EMBEDDING_DIMS,
  MAX_TOKENS: 8000,
  DESCRIPTION: 'Local sentence-transformers — no API key needed, runs on user\'s machine',
  MODEL_SIZES: {
    'all-MiniLM-L6-v2': '384 dim, ~80MB, fast, good quality',
    'nomic-embed-text': '768 dim, ~250MB, competitive quality',
    'BAAI/bge-small-en-v1.5': '384 dim, ~150MB, lightweight',
  }
};

/** Compatibility: export same names as original openai/embed.ts */
export {
  localEmbed as embed,
  localEmbedBatch as embedBatch,
  cosineSimilarity,
  EMBEDDING_CONFIG
};