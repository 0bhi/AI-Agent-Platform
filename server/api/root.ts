import { createTRPCRouter } from "@/server/api/trpc"
import { agentRouter } from "@/server/api/routers/agent"
import { documentRouter } from "@/server/api/routers/document"
import { chatRouter } from "@/server/api/routers/chat"

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  agent: agentRouter,
  document: documentRouter,
  chat: chatRouter,
})

// export type definition of API
export type AppRouter = typeof appRouter

