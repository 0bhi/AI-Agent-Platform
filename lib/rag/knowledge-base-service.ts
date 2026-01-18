/**
 * Knowledge Base Service Implementation
 * This implements IKnowledgeBaseService interface for Agent 2's knowledge base tool
 */

import { retrieveChunks } from "./retrieval"

export interface KnowledgeBaseSearchRequest {
  agentId: string
  query: string
  limit?: number
}

export interface KnowledgeBaseSearchResult {
  chunks: Array<{
    id: string
    documentId: string
    content: string
    metadata?: any
    similarity?: number
  }>
}

/**
 * Knowledge Base Service that implements the interface expected by Agent 2
 * This service wraps our RAG retrieval functionality
 */
export class KnowledgeBaseService {
  async search(request: KnowledgeBaseSearchRequest): Promise<KnowledgeBaseSearchResult> {
    const { agentId, query, limit = 5 } = request

    // Use our RAG retrieval function
    const chunks = await retrieveChunks(query, agentId)

    // Format results to match IKnowledgeBaseService interface
    const formattedChunks = chunks.slice(0, limit).map((chunk) => ({
      id: chunk.id,
      documentId: chunk.documentId,
      content: chunk.content,
      metadata: {
        ...chunk.metadata,
        chunkIndex: chunk.chunkIndex,
      },
      similarity: chunk.score, // Map score to similarity
    }))

    return {
      chunks: formattedChunks,
    }
  }
}

/**
 * Create a knowledge base service instance
 * This should be injected into Agent 2's KnowledgeBaseSearchTool
 */
export function createKnowledgeBaseService(): KnowledgeBaseService {
  return new KnowledgeBaseService()
}

