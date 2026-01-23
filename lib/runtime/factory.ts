/**
 * Runtime Engine Factory
 * 
 * Creates and manages runtime engine instances.
 * Allows easy switching between scratch (learning) and production implementations.
 */

import type { IRuntimeEngine, RuntimeEngineConfig, ExecutionContext, RuntimeExecutionResult } from "./shared/interfaces";
import type { AgentConfig } from "@/lib/types/agent";
import { ReActEngine } from "./scratch/react-engine";
import { LangChainAgentExecutor } from "./production/langchain-agent";

export type RuntimeEngineType = "scratch" | "production";

/**
 * Factory for creating runtime engines
 */
export class RuntimeEngineFactory {
  /**
   * Create a runtime engine based on the specified type
   */
  static create(
    type: RuntimeEngineType = "production",
    config: RuntimeEngineConfig = {}
  ): IRuntimeEngine {
    switch (type) {
      case "scratch":
        return new ReActEngine(config);
      case "production":
        return new LangChainAgentExecutor({
          ...config,
          enableLangSmith: process.env.LANGSMITH_API_KEY !== undefined,
        });
      default:
        throw new Error(`Unknown runtime engine type: ${type}`);
    }
  }

  /**
   * Get the default runtime engine type
   * Can be overridden via environment variable
   */
  static getDefaultType(): RuntimeEngineType {
    const envType = process.env.DEFAULT_RUNTIME_ENGINE;
    if (envType === "scratch" || envType === "production") {
      return envType;
    }
    return "production"; // Default to production
  }

  /**
   * Get metadata about available runtime engines
   */
  static getEngineMetadata(type: RuntimeEngineType) {
    switch (type) {
      case "scratch":
        return {
          type: "scratch" as const,
          name: "Custom ReAct Engine",
          description: "From-scratch implementation for learning purposes",
          version: "1.0.0",
          features: [
            "Custom ReAct loop implementation",
            "Text-based tool calling",
            "Manual state management",
            "Educational/learning focused",
          ],
        };
      case "production":
        return {
          type: "production" as const,
          name: "LangChain Agent Executor",
          description: "Production-grade implementation using LangChain",
          version: "1.0.0",
          features: [
            "LangChain ReActAgentExecutor",
            "LangSmith observability",
            "Built-in error handling",
            "100+ pre-built tools",
            "Streaming support",
            "Production-ready",
          ],
        };
      default:
        throw new Error(`Unknown runtime engine type: ${type}`);
    }
  }

  /**
   * List all available runtime engine types
   */
  static listAvailableTypes(): RuntimeEngineType[] {
    return ["scratch", "production"];
  }
}

/**
 * Convenience function to create a runtime engine
 */
export function createRuntimeEngine(
  type?: RuntimeEngineType,
  config?: RuntimeEngineConfig
): IRuntimeEngine {
  const engineType = type || RuntimeEngineFactory.getDefaultType();
  return RuntimeEngineFactory.create(engineType, config);
}

