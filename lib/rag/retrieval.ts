/**
 * RAG Retrieval - Hybrid search combining vector similarity and keyword search
 */

import { prisma } from "@/lib/db"
import { generateEmbedding } from "./embeddings"

const VECTOR_WEIGHT = 0.7 // 70% vector similarity
const KEYWORD_WEIGHT = 0.3 // 30% keyword search
const TOP_K = 5 // Return top 5 chunks

export interface ChunkResult {
  id: string
  documentId: string
  content: string
  chunkIndex: number
  metadata: any
  score: number
}

/**
 * Hybrid search: 70% vector similarity + 30% keyword search
 * Returns top 5 chunks
 */
export async function retrieveChunks(
  query: string,
  agentId?: string,
  documentId?: string
): Promise<ChunkResult[]> {
  // Generate query embedding
  const queryEmbedding = await generateEmbedding(query)

  // Build WHERE clause for filtering
  const whereClause: any = {}
  if (agentId) {
    whereClause.document = { agentId }
  }
  if (documentId) {
    whereClause.documentId = documentId
  }

  // Vector similarity search using pgvector
  // Note: This is a simplified query. In production, you'd use proper pgvector functions
  // For now, we'll use a placeholder that works with Prisma
  // In production, you'd need to use raw SQL: SELECT *, 1 - (embedding <=> $1::vector) as similarity
    
  // Get all chunks (or filtered chunks)
  // Note: Full vector search requires raw SQL with pgvector, so we'll do a two-step process
  // 1. Get chunks (filtered if needed)
  // 2. Calculate similarity in memory (for MVP) or use raw SQL

  const chunks = await prisma.documentChunk.findMany({
    where: whereClause,
    include: {
      document: {
        select: {
          agentId: true,
          name: true,
          type: true,
        },
      },
    },
  })

  // For MVP, we'll calculate cosine similarity in memory
  // In production, use pgvector's built-in operators (<=>, <->) for efficiency
  const chunksWithScores = chunks
    .map((chunk) => {
      // Vector similarity (cosine similarity)
      let vectorScore = 0
      if (chunk.embedding) {
        // Parse embedding from pgvector format
        // In production, this would be handled by Prisma or raw SQL
        // For now, we'll assume embedding is stored as JSON array
        const embedding = Array.isArray(chunk.embedding)
          ? chunk.embedding
          : JSON.parse(chunk.embedding as any)
        
        vectorScore = cosineSimilarity(queryEmbedding, embedding)
      }

      // Keyword search score (simple text matching)
      const queryLower = query.toLowerCase()
      const contentLower = chunk.content.toLowerCase()
      const keywordMatches = (contentLower.match(new RegExp(queryLower.split(/\s+/).join("|"), "g")) || []).length
      const keywordScore = Math.min(keywordMatches / 10, 1) // Normalize to 0-1

      // Hybrid score
      const score = vectorScore * VECTOR_WEIGHT + keywordScore * KEYWORD_WEIGHT

      return {
        id: chunk.id,
        documentId: chunk.documentId,
        content: chunk.content,
        chunkIndex: chunk.chunkIndex,
        metadata: chunk.metadata,
        score,
      }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K)

  return chunksWithScores
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length")
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i]! * b[i]!
    normA += a[i]! * a[i]!
    normB += b[i]! * b[i]!
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

