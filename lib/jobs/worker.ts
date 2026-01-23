/**
 * BullMQ Worker
 * Processes background jobs for agent executions
 */

import { Worker, WorkerOptions } from "bullmq";
import { getRedisClient } from "./queue";
import { JobType, AgentExecutionJobData } from "./queue";
import { createRuntimeEngine } from "@/lib/runtime";
import { toolRegistry } from "@/lib/tools/registry";
import { KnowledgeBaseSearchTool } from "@/lib/tools/knowledge-base-search";
import { createKnowledgeBaseService } from "@/lib/rag/knowledge-base-service";
import type { AgentConfig } from "@/lib/types/agent";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

let agentExecutionWorker: Worker | null = null;

/**
 * Map database Agent to AgentConfig
 */
async function mapAgentToAgentConfig(agentId: string): Promise<{ config: AgentConfig; runtimeEngine: string }> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: { agentTools: true },
  });

  if (!agent) {
    throw new Error(`Agent with id ${agentId} not found`);
  }

  const modelMap: Record<string, AgentConfig["model"]> = {
    "llama-3.3-70b-versatile": "groq:llama-3.3-70b-versatile",
    "llama-3.1-8b-instant": "groq:llama-3.1-8b-instant",
    "mixtral-8x7b-32768": "groq:mixtral-8x7b-32768",
  };

  const mappedModel = modelMap[agent.model] || ("groq:llama-3.3-70b-versatile" as AgentConfig["model"]);

  const enabledTools = agent.agentTools
    .filter((at) => at.enabled)
    .map((at) => {
      if (at.toolName === "knowledge_base") return "knowledge_base_search";
      return at.toolName;
    });

  return {
    config: {
      id: agent.id,
      userId: agent.userId,
      name: agent.name,
      systemPrompt: agent.systemPrompt,
      model: mappedModel,
      temperature: agent.temperature,
      maxTokens: agent.maxTokens,
      tools: enabledTools,
      isPublic: agent.isPublic,
      createdAt: agent.createdAt,
      updatedAt: agent.updatedAt,
    },
    runtimeEngine: agent.runtimeEngine || "production",
  };
}

/**
 * Create agent execution worker
 */
export function createAgentExecutionWorker() {
  if (agentExecutionWorker) {
    return agentExecutionWorker;
  }

  const connection = getRedisClient();
  
  const workerOptions: WorkerOptions = {
    connection: {
      host: connection.options.host || "localhost",
      port: connection.options.port || 6379,
      password: connection.options.password,
    },
    concurrency: 5, // Process up to 5 jobs concurrently
    limiter: {
      max: 10, // Max 10 jobs
      duration: 1000, // Per second
    },
  };

  agentExecutionWorker = new Worker(
    JobType.AGENT_EXECUTION,
    async (job) => {
      const data = job.data as AgentExecutionJobData;
      
      try {
        // Update job progress
        await job.updateProgress(10);

        // Map agent to config
        const { config: agentConfig, runtimeEngine } = await mapAgentToAgentConfig(data.agentId);
        await job.updateProgress(20);

        // Inject knowledge base service if needed
        if (agentConfig.tools.includes("knowledge_base_search")) {
          const kbTool = toolRegistry.get("knowledge_base_search") as KnowledgeBaseSearchTool | undefined;
          if (kbTool) {
            const kbService = createKnowledgeBaseService();
            kbTool.setKnowledgeBaseService(kbService);
          }
        }
        await job.updateProgress(30);

        // Create runtime engine using factory (respects agent's runtimeEngine setting)
        const executor = createRuntimeEngine(runtimeEngine as "scratch" | "production", {
          maxIterations: data.config?.maxIterations || 20,
          enableStreaming: false, // Background jobs don't stream
        });
        await job.updateProgress(40);

        // Execute agent
        const result = await executor.execute(agentConfig, data.input, {
          userId: data.userId,
          sessionId: data.sessionId,
        });
        await job.updateProgress(90);

        // Save execution trace
        await prisma.execution.create({
          data: {
            id: result.trace.id,
            sessionId: data.sessionId || "",
            status: result.trace.status,
            steps: result.trace.steps as any,
            tokens: result.trace.totalTokens.total,
            cost: result.trace.totalCost,
            duration: result.trace.duration,
            error: result.trace.error,
          },
        });
        await job.updateProgress(100);

        return {
          success: result.success,
          trace: result.trace,
          error: result.error,
        };
      } catch (error) {
        throw new Error(
          `Agent execution failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    },
    workerOptions
  );

  // Handle worker events
  agentExecutionWorker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
  });

  agentExecutionWorker.on("failed", (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
  });

  agentExecutionWorker.on("error", (err) => {
    console.error("Worker error:", err);
  });

  return agentExecutionWorker;
}

/**
 * Close worker
 */
export async function closeWorker() {
  if (agentExecutionWorker) {
    await agentExecutionWorker.close();
    agentExecutionWorker = null;
  }
}

