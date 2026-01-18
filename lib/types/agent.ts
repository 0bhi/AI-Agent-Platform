/**
 * Core Type Definitions for Agent Runtime Engine
 * These types align with the database schema from Agent 1
 */

import { z } from "zod";
import { JSONSchema7 } from "json-schema";

/**
 * Supported LLM Models (Groq only)
 */
export type LLMModel = "groq:llama-3.3-70b-versatile" | "groq:llama-3.1-8b-instant" | "groq:mixtral-8x7b-32768";

/**
 * Agent Configuration
 */
export interface AgentConfig {
  id: string;
  userId: string;
  name: string;
  systemPrompt: string;
  model: LLMModel;
  fallbackModels?: LLMModel[];
  temperature?: number;
  maxTokens?: number;
  tools: string[]; // List of enabled tool names
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Tool Call Request
 */
export interface ToolCall {
  id: string;
  toolName: string;
  parameters: Record<string, unknown>;
  timestamp: Date;
}

/**
 * Tool Execution Result
 */
export interface ToolResult {
  toolCallId: string;
  toolName: string;
  success: boolean;
  result?: unknown;
  error?: string;
  executionTime: number; // in milliseconds
}

/**
 * ReAct Step Types
 */
export type StepType = "thought" | "action" | "observation" | "final";

/**
 * Execution Step in ReAct Loop
 */
export interface ExecutionStep {
  id: string;
  type: StepType;
  iteration: number;
  content: string;
  toolCall?: ToolCall;
  toolResult?: ToolResult;
  timestamp: Date;
  tokensUsed?: {
    input: number;
    output: number;
  };
}

/**
 * Token Usage Tracking
 */
export interface TokenUsage {
  input: number;
  output: number;
  total: number;
}

/**
 * Cost Tracking (per 1K tokens)
 */
export interface ModelCost {
  inputCostPer1K: number;
  outputCostPer1K: number;
}

export const MODEL_COSTS: Record<LLMModel, ModelCost> = {
  "groq:llama-3.3-70b-versatile": { inputCostPer1K: 0.00, outputCostPer1K: 0.00 }, // Free tier
  "groq:llama-3.1-8b-instant": { inputCostPer1K: 0.00, outputCostPer1K: 0.00 }, // Free tier
  "groq:mixtral-8x7b-32768": { inputCostPer1K: 0.00, outputCostPer1K: 0.00 }, // Free tier
};

/**
 * Calculate cost from token usage and model
 */
export function calculateCost(tokens: TokenUsage, model: LLMModel): number {
  const costs = MODEL_COSTS[model];
  const inputCost = (tokens.input / 1000) * costs.inputCostPer1K;
  const outputCost = (tokens.output / 1000) * costs.outputCostPer1K;
  return inputCost + outputCost;
}

/**
 * Agent State during ReAct Loop
 */
export interface AgentState {
  goal: string; // User's input/request
  memory: string[]; // Accumulated context from previous steps
  scratchpad: ExecutionStep[]; // All steps in current execution
  toolResults: ToolResult[]; // All tool execution results
  iteration: number; // Current iteration (max 20)
  isComplete: boolean; // Whether task is complete
  finalAnswer?: string; // Final response when complete
}

/**
 * Execution Status
 */
export type ExecutionStatus = "pending" | "running" | "completed" | "failed" | "timeout";

/**
 * Complete Execution Trace
 */
export interface ExecutionTrace {
  id: string;
  sessionId: string;
  agentId: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  totalTokens: TokenUsage;
  totalCost: number;
  duration: number; // in milliseconds
  startTime: Date;
  endTime?: Date;
  error?: string;
  modelUsed: LLMModel;
  fallbacksUsed?: LLMModel[]; // If fallback chain was used
}

/**
 * ReAct Prompt Template Context
 */
export interface ReActPromptContext {
  systemPrompt: string;
  goal: string;
  scratchpad: string; // Formatted scratchpad from steps
  availableTools: string; // List of available tools with descriptions
}

/**
 * LLM Response from Agent
 */
export interface LLMResponse {
  thought?: string;
  action?: {
    toolName: string;
    parameters: Record<string, unknown>;
  };
  observation?: string;
  finalAnswer?: string;
  tokensUsed: TokenUsage;
}

/**
 * Tool Schema Definition
 */
export interface ToolSchema {
  name: string;
  description: string;
  parameters: JSONSchema7;
}

/**
 * Tool Safety Configuration
 */
export interface ToolSafetyConfig {
  requiresApproval?: boolean;
  rateLimit?: {
    maxCalls: number;
    windowMs: number;
  };
  timeout?: number; // in milliseconds
  allowedUsers?: string[]; // If specified, only these users can use it
}

/**
 * Knowledge Base Search Interface (for Agent 3 to implement)
 */
export interface KnowledgeBaseSearchRequest {
  agentId: string;
  query: string;
  limit?: number; // Default: 5
}

export interface KnowledgeBaseSearchResult {
  chunks: Array<{
    id: string;
    documentId: string;
    content: string;
    metadata: Record<string, unknown>;
    similarity: number;
  }>;
}

/**
 * Knowledge Base Search Service Interface
 * Agent 3 should implement this interface
 */
export interface IKnowledgeBaseService {
  search(request: KnowledgeBaseSearchRequest): Promise<KnowledgeBaseSearchResult>;
}


