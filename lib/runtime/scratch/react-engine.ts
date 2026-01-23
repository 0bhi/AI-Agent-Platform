/**
 * Custom ReAct Runtime Engine (From Scratch)
 * 
 * This is a learning implementation built from scratch to understand how ReAct works.
 * For production use, see lib/runtime/production/langchain-agent.ts
 * 
 * Implements Think → Act → Observe loop for agent execution
 */

import { AgentConfig, AgentState, ExecutionStep, ExecutionTrace, ExecutionStatus, TokenUsage } from "@/lib/types/agent";
import { LLMClient, LLMClientConfig } from "@/lib/llm/client";
import { buildReActSystemPrompt, buildReActUserPrompt, parseReActResponse } from "@/lib/llm/prompts";
import { toolRegistry } from "@/lib/tools/registry";
import { calculateCost } from "@/lib/types/agent";
import * as crypto from "crypto";
import { CoreMessage } from "ai";
import type { IRuntimeEngine, RuntimeEngineConfig, ExecutionContext, RuntimeExecutionResult } from "../shared/interfaces";

const MAX_ITERATIONS = 20;

export interface ReActEngineConfig extends RuntimeEngineConfig {
  maxIterations?: number;
  enableStreaming?: boolean;
  onStep?: (step: ExecutionStep) => void;
}

/**
 * Custom ReAct Runtime Engine (From Scratch)
 * 
 * This implementation is built from scratch for educational purposes.
 * It demonstrates the core ReAct loop: Think → Act → Observe
 */
export class ReActEngine implements IRuntimeEngine {
  private config: ReActEngineConfig;
  private llmClient?: LLMClient;

  constructor(config: ReActEngineConfig = {}) {
    this.config = config;
  }

  /**
   * Execute agent with ReAct loop
   */
  async execute(
    agentConfig: AgentConfig,
    userInput: string,
    context: ExecutionContext
  ): Promise<RuntimeExecutionResult> {
    const executionId = crypto.randomUUID();
    const startTime = Date.now();

    // Initialize state
    const state: AgentState = {
      goal: userInput,
      memory: [],
      scratchpad: [],
      toolResults: [],
      iteration: 0,
      isComplete: false,
    };

    // Initialize LLM client
    const llmConfig: LLMClientConfig = {
      model: agentConfig.model,
      fallbackModels: agentConfig.fallbackModels || [],
      temperature: agentConfig.temperature || 0.7,
      maxTokens: agentConfig.maxTokens || 4000,
    };
    this.llmClient = new LLMClient(llmConfig);

    // Track token usage and costs
    let totalTokens: TokenUsage = { input: 0, output: 0, total: 0 };
    let modelUsed = agentConfig.model;
    const fallbacksUsed: string[] = [];

    // Get tool schemas for function calling
    const toolSchemas = toolRegistry.getToolSchemas(agentConfig.tools || []);

    // Build system prompt
    const systemPrompt = buildReActSystemPrompt(agentConfig, agentConfig.tools || []);

    let status: ExecutionStatus = "running";
    let error: string | undefined;
    const maxIterations = this.config.maxIterations || MAX_ITERATIONS;

    try {
      // Main ReAct loop
      while (!state.isComplete && state.iteration < maxIterations) {
        state.iteration++;

        // Build messages for LLM
        const messages: CoreMessage[] = [
          { role: "system", content: systemPrompt },
          { role: "user", content: buildReActUserPrompt(state) },
        ];

        // Step 1: Think (LLM generates thought and/or action)
        let thoughtStep: ExecutionStep | undefined;
        let actionStep: ExecutionStep | undefined;

        try {
          // ReAct uses text-based tool calls, not function calling
          // Tools are described in the system prompt, so we don't pass them to the LLM
          // The LLM will output text in the format: Action: tool_name, Action Input: {...}
          const response = await this.llmClient.generate(messages, undefined);

          // Track token usage
          totalTokens.input += response.tokensUsed.input;
          totalTokens.output += response.tokensUsed.output;
          totalTokens.total += response.tokensUsed.total;

          // Track model usage
          if (response.modelUsed !== modelUsed) {
            if (!fallbacksUsed.includes(response.modelUsed)) {
              fallbacksUsed.push(response.modelUsed);
            }
            modelUsed = response.modelUsed;
          }

          // Parse response - try to extract tool calls from response
          const parsed = parseReActResponse(response.text);

          // Create thought step
          if (parsed.thought || response.text) {
            thoughtStep = {
              id: crypto.randomUUID(),
              type: "thought",
              iteration: state.iteration,
              content: parsed.thought || response.text,
              timestamp: new Date(),
              tokensUsed: response.tokensUsed,
            };
            state.scratchpad.push(thoughtStep);

            if (this.config.onStep) {
              this.config.onStep(thoughtStep);
            }
          }

          // Check for final answer
          if (parsed.finalAnswer) {
            state.finalAnswer = parsed.finalAnswer;
            state.isComplete = true;

            const finalStep: ExecutionStep = {
              id: crypto.randomUUID(),
              type: "final",
              iteration: state.iteration,
              content: parsed.finalAnswer,
              timestamp: new Date(),
            };
            state.scratchpad.push(finalStep);

            if (this.config.onStep) {
              this.config.onStep(finalStep);
            }
            break;
          }

          // Execute action if present
          if (parsed.action) {
            const toolResult = await this.executeTool(parsed.action.toolName, parsed.action.parameters, {
              agentId: agentConfig.id,
              userId: context.userId,
              sessionId: context.sessionId,
              executionId,
            });

            // Create action step
            actionStep = {
              id: crypto.randomUUID(),
              type: "action",
              iteration: state.iteration,
              content: `Executing tool: ${parsed.action.toolName}`,
              toolCall: {
                id: crypto.randomUUID(),
                toolName: parsed.action.toolName,
                parameters: parsed.action.parameters,
                timestamp: new Date(),
              },
              timestamp: new Date(),
            };
            state.scratchpad.push(actionStep);

            if (this.config.onStep) {
              this.config.onStep(actionStep);
            }

            // Create observation step
            const observationContent = toolResult.success
              ? JSON.stringify(toolResult.result)
              : `Error: ${toolResult.error}`;

            const observationStep: ExecutionStep = {
              id: crypto.randomUUID(),
              type: "observation",
              iteration: state.iteration,
              content: observationContent,
              toolResult: {
                toolCallId: actionStep.toolCall!.id,
                toolName: parsed.action.toolName,
                success: toolResult.success,
                result: toolResult.result,
                error: toolResult.error,
                executionTime: 0, // Could track this if needed
              },
              timestamp: new Date(),
            };
            state.scratchpad.push(observationStep);
            state.toolResults.push(observationStep.toolResult!);

            if (this.config.onStep) {
              this.config.onStep(observationStep);
            }

            // Add observation to memory for next iteration
            state.memory.push(observationContent);
          }
        } catch (llmError) {
          error = `LLM error at iteration ${state.iteration}: ${llmError instanceof Error ? llmError.message : String(llmError)}`;
          console.error(error, llmError);
          status = "failed";
          break;
        }
      }

      // Check if max iterations reached
      if (!state.isComplete && state.iteration >= maxIterations) {
        status = "timeout";
        error = `Maximum iterations (${maxIterations}) reached without completion`;
      }

      // If still incomplete, try to get final answer
      if (!state.isComplete && status !== "failed") {
        try {
          const messages: CoreMessage[] = [
            { role: "system", content: systemPrompt },
            { role: "user", content: buildReActUserPrompt(state) },
            {
              role: "assistant",
              content: `Based on the information gathered, provide a final answer to: ${state.goal}`,
            },
          ];

          const finalResponse = await this.llmClient.generate(messages);
          totalTokens.input += finalResponse.tokensUsed.input;
          totalTokens.output += finalResponse.tokensUsed.output;
          totalTokens.total += finalResponse.tokensUsed.total;

          state.finalAnswer = finalResponse.text;
          state.isComplete = true;
          status = "completed";

          const finalStep: ExecutionStep = {
            id: crypto.randomUUID(),
            type: "final",
            iteration: state.iteration,
            content: finalResponse.text,
            timestamp: new Date(),
            tokensUsed: finalResponse.tokensUsed,
          };
          state.scratchpad.push(finalStep);

          if (this.config.onStep) {
            this.config.onStep(finalStep);
          }
        } catch (finalError) {
          error = `Failed to generate final answer: ${finalError instanceof Error ? finalError.message : String(finalError)}`;
          status = "failed";
        }
      } else if (state.isComplete) {
        status = "completed";
      }
    } catch (execError) {
      error = `Execution error: ${execError instanceof Error ? execError.message : String(execError)}`;
      status = "failed";
      console.error(execError);
    }

    const endTime = Date.now();
    const duration = endTime - startTime;
    const totalCost = calculateCost(totalTokens, modelUsed as any);

    // Build execution trace
    const trace: ExecutionTrace = {
      id: executionId,
      sessionId: context.sessionId || "",
      agentId: agentConfig.id,
      status,
      steps: state.scratchpad,
      totalTokens,
      totalCost,
      duration,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      error,
      modelUsed: modelUsed as any,
      fallbacksUsed: fallbacksUsed.length > 0 ? (fallbacksUsed as any) : undefined,
    };

    return {
      trace,
      success: status === "completed",
      error,
    };
  }

  /**
   * Execute a tool
   */
  private async executeTool(
    toolName: string,
    parameters: Record<string, unknown>,
    context: { agentId: string; userId: string; sessionId?: string; executionId?: string }
  ): Promise<{ success: boolean; result?: unknown; error?: string }> {
    const tool = toolRegistry.get(toolName);
    if (!tool) {
      return {
        success: false,
        error: `Tool "${toolName}" not found or not available`,
      };
    }

    // Validate parameters
    const validation = tool.validate(parameters);
    if (!validation.valid) {
      return {
        success: false,
        error: `Invalid parameters: ${validation.errors?.join(", ")}`,
      };
    }

    // Execute tool
    try {
      const result = await tool.execute(parameters, context);

      if (!result.success) {
        return {
          success: false,
          error: result.error || "Tool execution failed",
        };
      }

      return {
        success: true,
        result: result.result,
      };
    } catch (toolError) {
      return {
        success: false,
        error: `Tool execution error: ${toolError instanceof Error ? toolError.message : String(toolError)}`,
      };
    }
  }
}

