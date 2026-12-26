import { getGeminiClient } from '../llm/geminiProvider.ts';
import type { EmbeddingProvider } from '../llm/types.ts';

export class GeminiEmbeddingProvider implements EmbeddingProvider {
  readonly name = 'gemini';
  readonly model = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2';

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const ai = getGeminiClient();

    // Batch in groups of 16 to stay within embedding request limits
    const vectors: number[][] = [];
    const batchSize = 16;
    for (let i = 0; i < texts.length; i += batchSize) {
      const slice = texts.slice(i, i + batchSize);
      const result = await ai.models.embedContent({
        model: this.model,
        contents: slice,
      });
      const embeddings = result.embeddings ?? [];
      if (embeddings.length !== slice.length) {
        throw new Error(
          `Embedding count mismatch: expected ${slice.length}, received ${embeddings.length}.`
        );
      }
      for (const emb of embeddings) {
        if (!emb.values || emb.values.length === 0) {
          throw new Error('Embedding provider returned an empty vector.');
        }
        // Keep full numeric precision trimmed to 4 decimals to fit Firestore cleanly
        vectors.push(emb.values.map((v) => Math.round(v * 10000) / 10000));
      }
    }
    return vectors;
  }
}

export class NomicEmbeddingStub implements EmbeddingProvider {
  readonly name = 'ollama-nomic';
  readonly model = 'nomic-embed-text';

  async embedTexts(): Promise<number[][]> {
    throw new Error(
      'nomic-embed-text via Ollama is not enabled in this runtime. Set EMBEDDING_PROVIDER=gemini.'
    );
  }
}

export function getActiveEmbeddingProvider(): EmbeddingProvider {
  const configured = (process.env.EMBEDDING_PROVIDER || 'gemini').toLowerCase();
  if (configured === 'ollama' || configured === 'nomic') {
    return new NomicEmbeddingStub();
  }
  return new GeminiEmbeddingProvider();
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
