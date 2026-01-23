/**
 * LangChain Tool Adapters
 * Wraps existing tools in LangChain StructuredTool format
 */

import { StructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { ITool, ToolExecutionContext } from "@/lib/types/tool";
import { toolRegistry } from "./registry";
import { CalculatorTool } from "./calculator";
import { WebSearchTool } from "./web-search";
import { KnowledgeBaseSearchTool } from "./knowledge-base-search";
import { FileReadTool, FileWriteTool } from "./file-operations";
import { APICallerTool } from "./api-caller";
import { CreateArtifactTool } from "./create-artifact";

/**
 * Convert JSON Schema to Zod schema (simplified version)
 */
function jsonSchemaToZod(schema: any): z.ZodTypeAny {
  if (schema.type === "string") {
    let zodType: z.ZodString = z.string();
    if (schema.enum) {
      return z.enum(schema.enum as [string, ...string[]]);
    }
    return zodType;
  }
  if (schema.type === "number") {
    let zodType: z.ZodNumber = z.number();
    if (schema.minimum !== undefined) zodType = zodType.min(schema.minimum);
    if (schema.maximum !== undefined) zodType = zodType.max(schema.maximum);
    return zodType;
  }
  if (schema.type === "boolean") {
    return z.boolean();
  }
  if (schema.type === "object") {
    const shape: Record<string, z.ZodTypeAny> = {};
    if (schema.properties) {
      for (const [key, value] of Object.entries(schema.properties)) {
        shape[key] = jsonSchemaToZod(value);
      }
    }
    return z.object(shape);
  }
  if (schema.type === "array") {
    return z.array(jsonSchemaToZod(schema.items || {}));
  }
  return z.any();
}

/**
 * Create a LangChain tool from an existing ITool
 */
export function createLangChainTool(
  tool: ITool,
  context: ToolExecutionContext
): StructuredTool {
  const zodSchema = jsonSchemaToZod(tool.parameters);

  return new StructuredTool({
    name: tool.name,
    description: tool.description,
    schema: zodSchema,
    func: async (input: any) => {
      try {
        // Validate parameters
        const validation = tool.validate(input);
        if (!validation.valid) {
          throw new Error(`Invalid parameters: ${validation.errors?.join(", ")}`);
        }

        // Execute tool
        const result = await tool.execute(input, context);
        
        if (!result.success) {
          throw new Error(result.error || "Tool execution failed");
        }

        // Return result as string (LangChain expects string output)
        return typeof result.result === "string"
          ? result.result
          : JSON.stringify(result.result, null, 2);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new Error(`Tool ${tool.name} failed: ${errorMessage}`);
      }
    },
  });
}

/**
 * Get all LangChain tools for an agent
 */
export function getLangChainTools(
  toolNames: string[],
  context: ToolExecutionContext
): StructuredTool[] {
  const tools: StructuredTool[] = [];
  
  for (const toolName of toolNames) {
    const tool = toolRegistry.get(toolName);
    if (tool) {
      tools.push(createLangChainTool(tool, context));
    }
  }
  
  return tools;
}

/**
 * Register pre-built LangChain community tools
 */
export async function getPreBuiltLangChainTools(): Promise<StructuredTool[]> {
  const tools: StructuredTool[] = [];
  
  try {
    // Dynamically import to avoid issues if packages aren't installed
    const { WikipediaQueryRun } = await import("@langchain/community/tools/wikipedia_query_run");
    const { DuckDuckGoSearchRun } = await import("@langchain/community/tools/duckduckgo_search");
    
    // Add Wikipedia tool
    tools.push(
      new WikipediaQueryRun({
        topKResults: 3,
        maxDocContentLength: 4000,
      })
    );
    
    // Add DuckDuckGo search tool
    tools.push(new DuckDuckGoSearchRun());
  } catch (error) {
    console.warn("Failed to load some pre-built LangChain tools:", error);
  }
  
  return tools;
}

