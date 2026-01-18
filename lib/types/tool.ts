/**
 * Tool System Type Definitions
 */

import { JSONSchema7 } from "json-schema";
import { ToolSafetyConfig } from "./agent";

/**
 * Tool Execution Context
 */
export interface ToolExecutionContext {
  agentId: string;
  userId: string;
  sessionId?: string;
  executionId?: string;
}

/**
 * Tool Execution Result
 */
export interface ToolExecutionResult {
  success: boolean;
  result?: unknown;
  error?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Tool Interface - All tools must implement this
 */
export interface ITool {
  /**
   * Unique identifier for the tool
   */
  name: string;

  /**
   * Human-readable description of what the tool does
   */
  description: string;

  /**
   * JSON Schema for parameter validation
   */
  parameters: JSONSchema7;

  /**
   * Safety configuration for the tool
   */
  safety?: ToolSafetyConfig;

  /**
   * Execute the tool with given parameters
   */
  execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult>;

  /**
   * Validate parameters against schema
   */
  validate(params: Record<string, unknown>): { valid: boolean; errors?: string[] };
}

/**
 * Tool Registry Interface
 */
export interface IToolRegistry {
  /**
   * Register a tool
   */
  register(tool: ITool): void;

  /**
   * Get a tool by name
   */
  get(name: string): ITool | undefined;

  /**
   * Get all registered tools
   */
  getAll(): ITool[];

  /**
   * Get tools by names (for agent configuration)
   */
  getTools(names: string[]): ITool[];

  /**
   * Check if a tool is registered
   */
  has(name: string): boolean;
}


