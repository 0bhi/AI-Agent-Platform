# AI Agent Platform - Project Structure

This document describes the correct project structure following Next.js 14 App Router best practices.

## Directory Structure

```
ai-agent-platform/
├── app/                          # Next.js App Router (pages and routes)
│   ├── api/
│   │   ├── auth/                # NextAuth routes
│   │   │   └── [...nextauth]/
│   │   └── trpc/                # tRPC API endpoint
│   │       └── [trpc]/
│   ├── agents/                  # Agent management pages
│   ├── chat/                    # Chat interface pages
│   ├── documents/               # Document management pages
│   ├── layout.tsx               # Root layout
│   ├── page.tsx                 # Home page
│   └── globals.css              # Global styles
│
├── components/                   # React components
│   ├── ui/                      # shadcn/ui components
│   ├── agents/                  # Agent-related components
│   ├── chat/                    # Chat components
│   ├── documents/               # Document components
│   ├── layout/                  # Layout components (sidebar, etc.)
│   └── providers.tsx            # Context providers
│
├── lib/                          # Shared utilities and libraries
│   ├── runtime/                 # Agent runtime engines
│   │   ├── scratch/            # From-scratch implementations (learning)
│   │   │   └── react-engine.ts
│   │   ├── production/          # Production implementations
│   │   │   └── langchain-agent.ts
│   │   ├── shared/             # Common interfaces
│   │   ├── factory.ts           # Factory for engine creation
│   │   └── index.ts            # Main exports
│   ├── tools/                   # Tool implementations
│   │   ├── base-tool.ts
│   │   ├── registry.ts
│   │   ├── calculator.ts
│   │   ├── web-search.ts
│   │   ├── knowledge-base-search.ts
│   │   ├── file-operations.ts
│   │   ├── api-caller.ts
│   │   └── create-artifact.ts
│   ├── types/                   # TypeScript type definitions
│   │   ├── agent.ts
│   │   └── tool.ts
│   ├── llm/                     # LLM client abstraction
│   │   ├── client.ts
│   │   └── prompts.ts
│   ├── rag/                     # RAG pipeline
│   │   ├── chunking.ts
│   │   ├── embeddings.ts
│   │   ├── ingestion.ts
│   │   ├── retrieval.ts
│   │   └── knowledge-base-service.ts
│   ├── trpc/                    # tRPC client setup
│   │   ├── client.ts
│   │   └── server.ts
│   ├── auth.ts                  # NextAuth utilities
│   ├── db.ts                    # Prisma client
│   └── utils.ts                 # General utilities
│
├── server/                       # Server-only code
│   └── api/
│       ├── root.ts              # Main tRPC router
│       ├── trpc.ts              # tRPC configuration
│       └── routers/
│           ├── agent.ts         # Agent procedures
│           ├── chat.ts          # Chat procedures
│           └── document.ts      # Document procedures
│
├── prisma/                       # Database schema
│   ├── schema.prisma
│   └── migrations/
│
├── types/                        # Global TypeScript types
│   └── next-auth.d.ts           # NextAuth type extensions
│
├── middleware.ts                 # Next.js middleware (auth)
├── next.config.js               # Next.js configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Dependencies
├── docker-compose.yml           # Docker services (PostgreSQL, Redis, Ollama)
└── .env.example                 # Environment variables template
```

## Key Principles

### 1. Next.js App Router Structure
- **`app/`** at root level (not in `src/`)
- Contains all routes, pages, and API endpoints
- Uses file-based routing

### 2. Component Organization
- **`components/`** at root level
- Organized by feature/module (agents, chat, documents)
- UI primitives in `components/ui/`

### 3. Shared Code
- **`lib/`** contains all shared utilities
- Organized by domain (runtime, tools, rag, llm)
- No business logic in `app/` or `components/`

### 4. Server Code
- **`server/`** contains server-only code (tRPC routers)
- Not imported in client components
- Can use Node.js APIs

### 5. No `src/` Directory
- Next.js 14 App Router works best without `src/`
- Keeps structure flat and clear
- Path aliases (`@/`) work from root

## Import Path Aliases

All imports use `@/` prefix pointing to root:

```typescript
// Components
import { Button } from "@/components/ui/button"

// Utilities
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"

// Runtime
import { ReActEngine } from "@/lib/runtime/react-engine"
import { toolRegistry } from "@/lib/tools/registry"

// Types
import type { AgentConfig } from "@/lib/types/agent"

// Server
import { appRouter } from "@/server/api/root"
```

## File Naming Conventions

- **Pages**: `page.tsx` (App Router convention)
- **Layouts**: `layout.tsx`
- **API Routes**: `route.ts`
- **Components**: PascalCase (`AgentForm.tsx`)
- **Utilities**: kebab-case (`react-engine.ts`)

## Best Practices

1. **Co-location**: Keep related files close together
2. **Barrel Exports**: Use `index.ts` for clean imports (optional)
3. **Type Safety**: Define types near where they're used
4. **Separation of Concerns**: Business logic in `lib/`, UI in `components/`
5. **Server vs Client**: Clearly separate with `server/` and `"use client"` directives

## Migration Status

⚠️ **Current Issue**: Files still in `src/` need to be moved to `lib/`

See `STRUCTURE_FIX_NEEDED.md` for migration steps.

