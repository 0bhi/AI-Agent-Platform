/**
 * RAG retrieval function for Agent 2's knowledge base tool
 * This is the interface that Agent 2 will call when using the knowledge_base tool
 */

import { retrieveChunks } from "./retrieval"

export interface KnowledgeBaseResult {
  chunks: Array<{
    content: string
    source: string
    metadata?: any
  }>
  query: string
}

/**
 * Retrieve knowledge base chunks for a given query
 * This function matches the interface expected by Agent 2's knowledge base tool
 */
export async function queryKnowledgeBase(
  query: string,
  agentId: string,
  options?: {
    documentId?: string
    topK?: number
  }
): Promise<KnowledgeBaseResult> {
  const chunks = await retrieveChunks(
    query,
    agentId,
    options?.documentId
  )

  // Format results for Agent 2's tool interface
  const formattedChunks = chunks.slice(0, options?.topK || 5).map((chunk) => {
    // Get document name for source
    return {
      content: chunk.content,
      source: `Document ${chunk.documentId}`, // Could be enhanced to include document name
      metadata: {
        ...chunk.metadata,
        chunkIndex: chunk.chunkIndex,
        score: chunk.score,
      },
    }
  })

  return {
    chunks: formattedChunks,
    query,
  }
}

