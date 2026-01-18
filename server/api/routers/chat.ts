import { z } from "zod"
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc"

export const chatRouter = createTRPCRouter({
  listSessions: protectedProcedure.query(async ({ ctx }) => {
    const sessions = await ctx.prisma.chatSession.findMany({
      where: { userId: ctx.userId },
      include: {
        agent: {
          select: {
            id: true,
            name: true,
            model: true,
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    })

    return sessions
  }),

  getSession: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const session = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: ctx.userId,
        },
        include: {
          agent: {
            include: {
              agentTools: true,
            },
          },
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      })

      if (!session) {
        throw new Error("Session not found")
      }

      return session
    }),

  createSession: protectedProcedure
    .input(
      z.object({
        agentId: z.string(),
        title: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify agent ownership
      const agent = await ctx.prisma.agent.findFirst({
        where: {
          id: input.agentId,
          userId: ctx.userId,
        },
      })

      if (!agent) {
        throw new Error("Agent not found")
      }

      const session = await ctx.prisma.chatSession.create({
        data: {
          userId: ctx.userId,
          agentId: input.agentId,
          title: input.title || `Chat with ${agent.name}`,
        },
        include: {
          agent: true,
        },
      })

      return session
    }),

  updateSessionTitle: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        title: z.string().min(1).max(200),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const existing = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: ctx.userId,
        },
      })

      if (!existing) {
        throw new Error("Session not found")
      }

      const session = await ctx.prisma.chatSession.update({
        where: { id: input.sessionId },
        data: { title: input.title },
      })

      return session
    }),

  deleteSession: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const existing = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: ctx.userId,
        },
      })

      if (!existing) {
        throw new Error("Session not found")
      }

      await ctx.prisma.chatSession.delete({
        where: { id: input.sessionId },
      })

      return { success: true }
    }),

  addMessage: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        role: z.enum(["user", "assistant", "system", "tool"]),
        content: z.string(),
        toolCalls: z.any().optional(),
        tokens: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const session = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: ctx.userId,
        },
      })

      if (!session) {
        throw new Error("Session not found")
      }

      const message = await ctx.prisma.message.create({
        data: {
          sessionId: input.sessionId,
          role: input.role,
          content: input.content,
          toolCalls: input.toolCalls,
          tokens: input.tokens,
        },
      })

      return message
    }),
})

