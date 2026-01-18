/**
 * Knowledge Base Search Tool - Interface for RAG retrieval
 * This tool provides an interface that Agent 3's RAG service can implement
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";
import { IKnowledgeBaseService, KnowledgeBaseSearchRequest } from "@/lib/types/agent";

export class KnowledgeBaseSearchTool extends BaseTool {
  name = "knowledge_base_search";
  description =
    "Search the agent's knowledge base using RAG (Retrieval-Augmented Generation). Returns relevant document chunks with their content and metadata from previously uploaded documents.";

  parameters = {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Search query to find relevant knowledge base content",
      },
      limit: {
        type: "number",
        description: "Maximum number of chunks to return (default: 5)",
        minimum: 1,
        maximum: 10,
      },
    },
    required: ["query"],
  };

  private knowledgeBaseService?: IKnowledgeBaseService;

  constructor(knowledgeBaseService?: IKnowledgeBaseService) {
    super();
    this.knowledgeBaseService = knowledgeBaseService;
  }

  /**
   * Set the knowledge base service (to be injected by Agent 3)
   */
  setKnowledgeBaseService(service: IKnowledgeBaseService): void {
    this.knowledgeBaseService = service;
  }

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { query, limit = 5 } = params;

    if (typeof query !== "string" || !query.trim()) {
      return this.error("Query must be a non-empty string");
    }

    if (!this.knowledgeBaseService) {
      return this.error(
        "Knowledge base service not configured. The RAG service (Agent 3) must implement IKnowledgeBaseService and inject it into this tool."
      );
    }

    try {
      const request: KnowledgeBaseSearchRequest = {
        agentId: context.agentId,
        query: query.trim(),
        limit: typeof limit === "number" ? limit : 5,
      };

      const result = await this.knowledgeBaseService.search(request);

      // Format results for agent consumption
      const formattedResults = {
        query,
        chunks: result.chunks.map((chunk) => ({
          id: chunk.id,
          documentId: chunk.documentId,
          content: chunk.content,
          metadata: chunk.metadata,
          similarity: chunk.similarity,
        })),
        total: result.chunks.length,
      };

      return this.success(formattedResults, {
        query,
        resultCount: formattedResults.total,
      });
    } catch (error) {
      return this.error(`Knowledge base search failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

