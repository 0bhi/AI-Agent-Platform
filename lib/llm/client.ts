/**
 * LLM Client Abstraction for Groq
 * Uses Groq's OpenAI-compatible API endpoint
 */

import { LLMModel, TokenUsage, MODEL_COSTS } from "@/lib/types/agent";
import { streamText, StreamTextResult, CoreMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import OpenAI from "openai";

export interface LLMClientConfig {
  model: LLMModel;
  fallbackModels?: LLMModel[];
  temperature?: number;
  maxTokens?: number;
  apiKey?: string;
}

export interface LLMClientResponse {
  text: string;
  tokensUsed: TokenUsage;
  modelUsed: LLMModel;
  finishReason?: string;
}

export interface LLMStreamResponse {
  stream: StreamTextResult;
  modelUsed: LLMModel;
}

// Groq client using OpenAI-compatible endpoint
let groqClient: OpenAI | null = null;

// AI SDK model provider for Groq - created lazily to ensure env vars are loaded
let groqProvider: ReturnType<typeof createOpenAI> | null = null;

/**
 * Get or create the Groq AI SDK provider
 */
function getGroqProvider() {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not set. Please configure it in your environment variables.");
  }

  if (!groqProvider) {
    groqProvider = createOpenAI({
      apiKey: apiKey,
      baseURL: "https://api.groq.com/openai/v1",
    });
  }

  return groqProvider;
}

/**
 * Map Groq model identifiers to actual API model names
 */
const GROQ_MODEL_MAP: Record<string, string> = {
  "llama-3.3-70b-versatile": "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant": "llama-3.1-8b-instant",
  "mixtral-8x7b-32768": "mixtral-8x7b-32768",
};

/**
 * Get the Vercel AI SDK model instance for Groq
 */
function getModel(model: LLMModel) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not set. Please configure it in your environment variables.");
  }
  
  if (model.startsWith("groq:")) {
    const modelKey = model.replace("groq:", "");
    const modelName = GROQ_MODEL_MAP[modelKey] || modelKey;
    
    try {
      const provider = getGroqProvider();
      const modelInstance = provider(modelName);
      
      if (!modelInstance) {
        throw new Error(`Failed to create model instance for ${model}. Check GROQ_API_KEY configuration.`);
      }
      
      return modelInstance;
    } catch (error) {
      throw new Error(`Failed to create Groq model ${model}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`Unsupported model: ${model}`);
}

/**
 * Extract token usage from response (if available)
 */
function extractTokenUsage(response: any, model: LLMModel): TokenUsage {
  // Try to get token usage from response
  const usage = response.usage || response.response?.usage || {};
  return {
    input: usage.promptTokens || usage.inputTokens || 0,
    output: usage.completionTokens || usage.outputTokens || 0,
    total: (usage.promptTokens || usage.inputTokens || 0) + (usage.completionTokens || usage.outputTokens || 0),
  };
}

/**
 * Multi-Model LLM Client with Fallback Chain
 */
export class LLMClient {
  private config: LLMClientConfig;
  private fallbackChain: LLMModel[];

  constructor(config: LLMClientConfig) {
    this.config = config;
    this.fallbackChain = [config.model, ...(config.fallbackModels || [])];
  }

  /**
   * Generate text completion with automatic fallback
   */
  async generate(messages: CoreMessage[], tools?: any): Promise<LLMClientResponse> {
    let lastError: Error | null = null;
    let modelsAttempted: LLMModel[] = [];

    // Only pass tools if they exist and are non-empty
    // Tools can be either an object (dictionary) or array, but we expect an object from the registry
    const toolsToUse = tools && (
      (typeof tools === 'object' && !Array.isArray(tools) && Object.keys(tools).length > 0) ||
      (Array.isArray(tools) && tools.length > 0)
    ) ? tools : undefined;

    for (const model of this.fallbackChain) {
      try {
        modelsAttempted.push(model);
        const sdkModel = getModel(model);

        const streamTextOptions: any = {
          model: sdkModel,
          messages,
          temperature: this.config.temperature,
          maxTokens: this.config.maxTokens,
        };

        // Only add tools if they're provided and valid
        if (toolsToUse) {
          streamTextOptions.tools = toolsToUse;
        }

        const result = await streamText(streamTextOptions);

        // Wait for the stream to complete and get final result
        let fullText = "";
        for await (const chunk of result.textStream) {
          fullText += chunk;
        }

        // Get final result with usage
        const finalResult = await result;

        const tokensUsed = extractTokenUsage(finalResult, model);

        return {
          text: fullText,
          tokensUsed,
          modelUsed: model,
          finishReason: finalResult.finishReason,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        // Continue to next model in fallback chain
        const errorDetails = error instanceof Error ? error.stack || error.message : String(error);
        console.warn(`Model ${model} failed, trying fallback...`, errorDetails);
        
        // If this is the last model or a critical error, log more details
        if (modelsAttempted.length === this.fallbackChain.length) {
          console.error(`All models failed. Last error details:`, errorDetails);
        }
      }
    }

    // All models failed
    throw new Error(
      `All models in fallback chain failed. Models attempted: ${modelsAttempted.join(", ")}. Last error: ${lastError?.message}`
    );
  }

  /**
   * Generate streaming text completion with automatic fallback
   */
  async generateStream(messages: CoreMessage[], tools?: any): Promise<LLMStreamResponse> {
    let lastError: Error | null = null;
    let modelsAttempted: LLMModel[] = [];

    for (const model of this.fallbackChain) {
      try {
        modelsAttempted.push(model);
        const sdkModel = getModel(model);

        const result = streamText({
          model: sdkModel,
          messages,
          tools,
          temperature: this.config.temperature,
          maxTokens: this.config.maxTokens,
        });

        return {
          stream: result,
          modelUsed: model,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.warn(`Model ${model} failed, trying fallback...`, lastError.message);
        // Continue to next model
      }
    }

    // All models failed
    throw new Error(
      `All models in fallback chain failed. Models attempted: ${modelsAttempted.join(", ")}. Last error: ${lastError?.message}`
    );
  }

  /**
   * Calculate cost for token usage
   */
  calculateCost(tokens: TokenUsage, model: LLMModel): number {
    const costs = MODEL_COSTS[model];
    const inputCost = (tokens.input / 1000) * costs.inputCostPer1K;
    const outputCost = (tokens.output / 1000) * costs.outputCostPer1K;
    return inputCost + outputCost;
  }
}

