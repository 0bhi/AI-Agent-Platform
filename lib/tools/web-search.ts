/**
 * Web Search Tool - Integration with Tavily API
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";

export class WebSearchTool extends BaseTool {
  name = "web_search";
  description = "Search the web for current information using Tavily API. Returns relevant articles, titles, and content snippets.";

  parameters = {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Search query string",
      },
      max_results: {
        type: "number",
        description: "Maximum number of results to return (default: 5)",
        minimum: 1,
        maximum: 10,
      },
    },
    required: ["query"],
  };

  private apiKey: string;
  private apiUrl = "https://api.tavily.com/search";

  constructor() {
    super();
    this.apiKey = process.env.TAVILY_API_KEY || "";
  }

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { query, max_results = 5 } = params;

    if (typeof query !== "string" || !query.trim()) {
      return this.error("Query must be a non-empty string");
    }

    if (!this.apiKey) {
      return this.error("Tavily API key not configured. Set TAVILY_API_KEY environment variable.");
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          api_key: this.apiKey,
          query,
          max_results: typeof max_results === "number" ? max_results : 5,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return this.error(`Tavily API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();

      // Format results for agent consumption
      const formattedResults = {
        query,
        results: data.results?.map((result: any) => ({
          title: result.title,
          url: result.url,
          content: result.content,
          score: result.score,
        })) || [],
        total: data.results?.length || 0,
      };

      return this.success(formattedResults, {
        query,
        resultCount: formattedResults.total,
      });
    } catch (error) {
      return this.error(`Web search failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

