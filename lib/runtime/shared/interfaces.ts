/**
 * Common interfaces for runtime engines
 * Both scratch and production implementations must implement these interfaces
 */

import type { AgentConfig, ExecutionTrace, ExecutionStep } from "@/lib/types/agent";

/**
 * Runtime engine execution context
 */
export interface ExecutionContext {
  userId: string;
  sessionId?: string;
}

/**
 * Runtime engine configuration
 */
export interface RuntimeEngineConfig {
  maxIterations?: number;
  enableStreaming?: boolean;
  onStep?: (step: ExecutionStep) => void;
}

/**
 * Runtime engine execution result
 */
export interface RuntimeExecutionResult {
  trace: ExecutionTrace;
  success: boolean;
  error?: string;
}

/**
 * Common interface that all runtime engines must implement
 * This allows easy switching between implementations
 */
export interface IRuntimeEngine {
  /**
   * Execute an agent with the given configuration and input
   */
  execute(
    agentConfig: AgentConfig,
    userInput: string,
    context: ExecutionContext
  ): Promise<RuntimeExecutionResult>;
}

/**
 * Runtime engine type
 */
export type RuntimeEngineType = "scratch" | "production";

/**
 * Runtime engine metadata
 */
export interface RuntimeEngineMetadata {
  type: RuntimeEngineType;
  name: string;
  description: string;
  version: string;
  features: string[];
}

