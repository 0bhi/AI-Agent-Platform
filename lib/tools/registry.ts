/**
 * Tool Registry - Manages all available tools
 */

import { ITool, IToolRegistry } from "@/lib/types/tool";
import { CalculatorTool } from "./calculator";
import { WebSearchTool } from "./web-search";
import { KnowledgeBaseSearchTool } from "./knowledge-base-search";
import { FileReadTool, FileWriteTool } from "./file-operations";
import { APICallerTool } from "./api-caller";
import { CreateArtifactTool } from "./create-artifact";

export class ToolRegistry implements IToolRegistry {
  private tools: Map<string, ITool> = new Map();

  constructor() {
    // Register core tools
    this.register(new CalculatorTool());
    this.register(new WebSearchTool());
    this.register(new KnowledgeBaseSearchTool());
    this.register(new FileReadTool());
    this.register(new FileWriteTool());
    this.register(new APICallerTool());
    this.register(new CreateArtifactTool());
  }

  register(tool: ITool): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool with name "${tool.name}" is already registered`);
    }
    this.tools.set(tool.name, tool);
  }

  get(name: string): ITool | undefined {
    return this.tools.get(name);
  }

  getAll(): ITool[] {
    return Array.from(this.tools.values());
  }

  getTools(names: string[]): ITool[] {
    return names
      .map((name) => this.tools.get(name))
      .filter((tool): tool is ITool => tool !== undefined);
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  /**
   * Sanitize JSON Schema by removing undefined values
   */
  private sanitizeSchema(schema: any): any {
    if (schema === null || schema === undefined) {
      return schema;
    }
    
    if (Array.isArray(schema)) {
      return schema.map(item => this.sanitizeSchema(item)).filter(item => item !== undefined);
    }
    
    if (typeof schema === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(schema)) {
        const sanitizedValue = this.sanitizeSchema(value);
        if (sanitizedValue !== undefined) {
          sanitized[key] = sanitizedValue;
        }
      }
      return sanitized;
    }
    
    return schema;
  }

  /**
   * Get tool schemas for LLM function calling
   * Returns tools in the format expected by Vercel AI SDK
   * Format: { toolName: { description: string, parameters: JSONSchema } }
   */
  getToolSchemas(toolNames?: string[]): Record<string, {
    description: string;
    parameters: Record<string, unknown>;
  }> {
    const tools = toolNames ? this.getTools(toolNames) : this.getAll();
    const toolsObject: Record<string, {
      description: string;
      parameters: Record<string, unknown>;
    }> = {};
    
    for (const tool of tools) {
      // Sanitize parameters to ensure no undefined values
      const sanitizedParams = this.sanitizeSchema(tool.parameters);
      
      toolsObject[tool.name] = {
        description: tool.description,
        parameters: sanitizedParams as Record<string, unknown>,
      };
    }
    
    return toolsObject;
  }
}

// Singleton instance
export const toolRegistry = new ToolRegistry();

