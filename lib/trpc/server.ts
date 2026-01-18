import "server-only"

import { cache } from "react"
import { headers } from "next/headers"
import { createCallerFactory, createTRPCContext } from "@/server/api/trpc"
import { appRouter } from "@/server/api/root"

const createContext = cache(() => {
  const heads = new Headers(headers())
  heads.set("x-trpc-source", "rsc")
  return createTRPCContext({
    headers: heads,
  })
})

export const api = createCallerFactory(appRouter)(createContext)

