import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc"
import { createRuntimeEngine, type RuntimeEngineType } from "@/lib/runtime"
import type { AgentConfig } from "@/lib/types/agent"
import { toolRegistry } from "@/lib/tools/registry"
import { KnowledgeBaseSearchTool } from "@/lib/tools/knowledge-base-search"
import { createKnowledgeBaseService } from "@/lib/rag/knowledge-base-service"

const toolNames = [
  "web_search",
  "calculator",
  "knowledge_base",
  "code_executor",
  "file_read",
  "file_write",
  "api_caller",
  "create_artifact",
] as const

/**
 * Map database Agent model to AgentConfig type
 */
function mapAgentToAgentConfig(agent: {
  id: string
  userId: string
  name: string
  systemPrompt: string
  model: string
  temperature: number
  maxTokens: number
  runtimeEngine: string
  isPublic: boolean
  createdAt: Date
  updatedAt: Date
  agentTools: Array<{ toolName: string; enabled: boolean }>
}): AgentConfig {
  // Map model format: "llama-3.3-70b-versatile" -> "groq:llama-3.3-70b-versatile"
  const modelMap: Record<string, AgentConfig["model"]> = {
    "llama-3.3-70b-versatile": "groq:llama-3.3-70b-versatile",
    "llama-3.1-8b-instant": "groq:llama-3.1-8b-instant",
    "mixtral-8x7b-32768": "groq:mixtral-8x7b-32768",
  }

  const mappedModel = modelMap[agent.model] || ("groq:llama-3.3-70b-versatile" as AgentConfig["model"])

  // Get enabled tools
  const enabledTools = agent.agentTools
    .filter((at) => at.enabled)
    .map((at) => {
      // Map tool name formats
      if (at.toolName === "knowledge_base") return "knowledge_base_search"
      return at.toolName
    })

  return {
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
  }
}

export const agentRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const agents = await ctx.prisma.agent.findMany({
      where: { userId: ctx.userId },
      include: {
        agentTools: true,
        _count: {
          select: {
            chatSessions: true,
            documents: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    })

    return agents
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const agent = await ctx.prisma.agent.findFirst({
        where: {
          id: input.id,
          userId: ctx.userId,
        },
        include: {
          agentTools: true,
        },
      })

      if (!agent) {
        throw new Error("Agent not found")
      }

      return agent
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        systemPrompt: z.string().optional().default(""),
        model: z.enum(["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"]).default("llama-3.3-70b-versatile"),
        temperature: z.number().min(0).max(2).default(0.7),
        maxTokens: z.number().min(1).max(8192).default(4096),
        runtimeEngine: z.enum(["scratch", "production"]).default("production"),
        tools: z.record(z.string(), z.boolean()).optional(),
        isPublic: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { tools, ...agentData } = input

      const agent = await ctx.prisma.agent.create({
        data: {
          ...agentData,
          userId: ctx.userId,
          agentTools: {
            create: Object.entries(tools || {}).map(([toolName, enabled]) => ({
              toolName,
              enabled,
            })),
          },
        },
        include: {
          agentTools: true,
        },
      })

      return agent
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).max(100).optional(),
        systemPrompt: z.string().optional(),
        model: z.enum(["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"]).optional(),
        temperature: z.number().min(0).max(2).optional(),
        maxTokens: z.number().min(1).max(8192).optional(),
        runtimeEngine: z.enum(["scratch", "production"]).optional(),
        tools: z.record(z.string(), z.boolean()).optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, tools, ...updateData } = input

      // Verify ownership
      const existing = await ctx.prisma.agent.findFirst({
        where: { id, userId: ctx.userId },
      })

      if (!existing) {
        throw new Error("Agent not found")
      }

      // Update agent
      const agent = await ctx.prisma.agent.update({
        where: { id },
        data: updateData,
        include: {
          agentTools: true,
        },
      })

      // Update tools if provided
      if (tools !== undefined) {
        // Delete existing tools
        await ctx.prisma.agentTool.deleteMany({
          where: { agentId: id },
        })

        // Create new tools
        await ctx.prisma.agentTool.createMany({
          data: Object.entries(tools).map(([toolName, enabled]) => ({
            agentId: id,
            toolName,
            enabled,
          })),
        })

        // Fetch updated agent with tools
        const updatedAgent = await ctx.prisma.agent.findUnique({
          where: { id },
          include: {
            agentTools: true,
          },
        })

        return updatedAgent!
      }

      return agent
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const existing = await ctx.prisma.agent.findFirst({
        where: { id: input.id, userId: ctx.userId },
      })

      if (!existing) {
        throw new Error("Agent not found")
      }

      await ctx.prisma.agent.delete({
        where: { id: input.id },
      })

      return { success: true }
    }),

  /**
   * Execute agent with ReAct loop
   */
  execute: protectedProcedure
    .input(
      z.object({
        agentId: z.string(),
        input: z.string().min(1, "Input cannot be empty"),
        sessionId: z.string().optional(),
        config: z
          .object({
            maxIterations: z.number().min(1).max(20).optional(),
            enableStreaming: z.boolean().optional(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { agentId, input: userInput, sessionId, config } = input

      try {
        // Fetch agent from database
        const agent = await ctx.prisma.agent.findFirst({
          where: {
            id: agentId,
            userId: ctx.userId,
          },
          include: {
            agentTools: true,
          },
        })

        if (!agent) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `Agent with id ${agentId} not found`,
          })
        }

        // Map to AgentConfig
        const agentConfig = mapAgentToAgentConfig(agent)

        // Inject knowledge base service into knowledge base tool if it's enabled
        if (agentConfig.tools.includes("knowledge_base_search")) {
          const kbTool = toolRegistry.get("knowledge_base_search") as KnowledgeBaseSearchTool | undefined
          if (kbTool) {
            const kbService = createKnowledgeBaseService()
            kbTool.setKnowledgeBaseService(kbService)
          }
        }

        // Get runtime engine type from agent (defaults to "production")
        const runtimeEngineType = (agent.runtimeEngine || "production") as RuntimeEngineType

        // Create runtime engine using factory
        const runtimeEngine = createRuntimeEngine(runtimeEngineType, {
          maxIterations: config?.maxIterations || 20,
          enableStreaming: config?.enableStreaming || false,
        })

        // Execute agent
        const result = await runtimeEngine.execute(agentConfig, userInput, {
          userId: ctx.userId,
          sessionId: sessionId,
        })

        // Save execution trace to database
        await ctx.prisma.execution.create({
          data: {
            id: result.trace.id,
            sessionId: sessionId || "",
            status: result.trace.status,
            steps: result.trace.steps as any,
            tokens: result.trace.totalTokens.total,
            cost: result.trace.totalCost,
            duration: result.trace.duration,
            error: result.trace.error,
          },
        })

        // Save final message to session if sessionId provided
        if (sessionId && result.success && result.trace.steps.length > 0) {
          const finalStep = result.trace.steps.find((s) => s.type === "final")
          if (finalStep) {
            await ctx.prisma.message.create({
              data: {
                sessionId,
                role: "assistant",
                content: finalStep.content,
                toolCalls: result.trace.steps
                  .filter((s) => s.toolCall)
                  .map((s) => ({
                    tool: s.toolCall?.toolName,
                    parameters: s.toolCall?.parameters,
                  })) as any,
                tokens: result.trace.totalTokens.total,
              },
            })
          }
        }

        return {
          success: result.success,
          trace: result.trace,
          error: result.error,
        }
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Agent execution failed: ${error instanceof Error ? error.message : String(error)}`,
          cause: error,
        })
      }
    }),
})

