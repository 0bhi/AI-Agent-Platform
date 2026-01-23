/**
 * Runtime Engine Exports
 * 
 * Main entry point for runtime engines.
 * Provides easy access to both scratch and production implementations.
 */

// Factory
export { RuntimeEngineFactory, createRuntimeEngine } from "./factory";
export type { RuntimeEngineType } from "./factory";

// Shared interfaces
export type {
  IRuntimeEngine,
  RuntimeEngineConfig,
  ExecutionContext,
  RuntimeExecutionResult,
  RuntimeEngineMetadata,
} from "./shared/interfaces";

// Scratch implementations (for learning)
export { ReActEngine } from "./scratch/react-engine";
export type { ReActEngineConfig } from "./scratch/react-engine";

// Production implementations
export { LangChainAgentExecutor } from "./production/langchain-agent";
export type { LangChainAgentConfig } from "./production/langchain-agent";

