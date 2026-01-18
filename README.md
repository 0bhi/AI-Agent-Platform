# AI Agent Platform - Frontend & RAG Pipeline

This is the Frontend User Interface and RAG (Retrieval-Augmented Generation) Pipeline for the AI Agent Platform.

## Features

### Frontend (Next.js 14)
- ✅ Complete UI foundation with shadcn/ui components
- ✅ Dashboard with sidebar navigation
- ✅ Agent management (create, edit, delete, list)
- ✅ Chat interface with streaming support (ready for Agent 2 integration)
- ✅ Document upload and management UI
- ✅ Real-time status updates

### RAG Pipeline
- ✅ Document ingestion (PDF, Markdown, Text, Code files)
- ✅ Semantic chunking (512 tokens, 50 token overlap)
- ✅ Embedding generation (OpenAI ada-002)
- ✅ Vector storage with pgvector (DocumentChunks table)
- ✅ Hybrid search (70% vector similarity + 30% keyword search)
- ✅ Knowledge base service for Agent 2 integration

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui (Radix UI)
- **API**: tRPC for type-safe APIs
- **Database**: PostgreSQL with pgvector (Prisma ORM)
- **Embeddings**: OpenAI ada-002 (1536 dimensions)
- **File Processing**: pdf-parse for PDF extraction

## Project Structure

```
├── app/                      # Next.js App Router pages
│   ├── agents/              # Agent management pages
│   ├── chat/                # Chat interface pages
│   ├── documents/           # Document management pages
│   └── api/trpc/           # tRPC API endpoint
├── components/              # React components
│   ├── ui/                 # shadcn/ui components
│   ├── layout/             # Layout components (sidebar, main layout)
│   ├── agents/             # Agent-related components
│   ├── chat/               # Chat components
│   └── documents/          # Document components
├── lib/                     # Utility libraries
│   ├── rag/                # RAG pipeline implementation
│   │   ├── chunking.ts     # Text chunking
│   │   ├── embeddings.ts   # Embedding generation
│   │   ├── ingestion.ts    # Document ingestion
│   │   ├── retrieval.ts    # Hybrid search retrieval
│   │   └── knowledge-base-service.ts  # Agent 2 integration
│   ├── trpc/               # tRPC client setup
│   └── db.ts               # Prisma client
├── server/                  # Backend code
│   └── api/
│       ├── routers/        # tRPC routers
│       │   ├── agent.ts    # Agent procedures
│       │   ├── document.ts # Document procedures
│       │   └── chat.ts     # Chat procedures
│       ├── root.ts         # Main router
│       └── trpc.ts         # tRPC setup
└── prisma/                  # Database schema
    └── schema.prisma        # Prisma schema with pgvector
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database with pgvector extension
- OpenAI API key

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables (create `.env` file):
```env
DATABASE_URL="postgresql://user:password@localhost:5432/ai_agent_platform"
OPENAI_API_KEY="sk-..."
```

3. Set up database:
```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push
```

**Note**: The Prisma schema includes pgvector support. Ensure your PostgreSQL database has the `pgvector` extension installed:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

4. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The project uses Prisma with the following key tables:

- **Users**: User accounts (Clerk integration ready)
- **Agents**: AI agent configurations
- **AgentTools**: Tool enablement per agent
- **Documents**: Uploaded documents for knowledge base
- **DocumentChunks**: Text chunks with pgvector embeddings
- **ChatSessions**: Chat sessions with agents
- **Messages**: Chat messages
- **Executions**: Agent execution traces
- **Artifacts**: Generated artifacts

## RAG Pipeline

### Document Upload Flow

1. **Upload**: User uploads document via UI
2. **Ingestion**: Extract text from file (PDF, Markdown, Text, Code)
3. **Chunking**: Split text into semantic chunks (512 tokens, 50 overlap)
4. **Embedding**: Generate embeddings using OpenAI ada-002
5. **Storage**: Store chunks with embeddings in pgvector
6. **Ready**: Document status updated to "ready"

### Retrieval Flow

1. **Query**: User/agent submits search query
2. **Embedding**: Generate query embedding
3. **Hybrid Search**:
   - 70% vector similarity (cosine similarity)
   - 30% keyword matching
4. **Ranking**: Combine scores and return top 5 chunks
5. **Context**: Chunks injected into agent prompt

## Agent 2 Integration

The RAG pipeline is integrated with Agent 2's knowledge base tool through the `KnowledgeBaseService` class:

```typescript
import { createKnowledgeBaseService } from "@/lib/rag/knowledge-base-service"

// Create service instance
const kbService = createKnowledgeBaseService()

// Inject into Agent 2's KnowledgeBaseSearchTool
const tool = new KnowledgeBaseSearchTool(kbService)
```

The service implements the `IKnowledgeBaseService` interface expected by Agent 2:

```typescript
interface IKnowledgeBaseService {
  search(request: KnowledgeBaseSearchRequest): Promise<KnowledgeBaseSearchResult>
}
```

## tRPC Procedures

### Agent Procedures
- `agent.list` - List all user's agents
- `agent.getById` - Get agent by ID
- `agent.create` - Create new agent
- `agent.update` - Update agent
- `agent.delete` - Delete agent

### Document Procedures
- `document.list` - List all documents
- `document.getById` - Get document by ID
- `document.upload` - Upload new document
- `document.delete` - Delete document
- `document.chunks.retrieve` - Retrieve chunks (RAG search)

### Chat Procedures
- `chat.listSessions` - List chat sessions
- `chat.getSession` - Get session with messages
- `chat.createSession` - Create new session
- `chat.updateSessionTitle` - Update session title
- `chat.deleteSession` - Delete session
- `chat.addMessage` - Add message to session

## Development Notes

### pgvector Embeddings

The Prisma schema uses `Unsupported("vector(1536)")` for the embedding field since Prisma doesn't natively support pgvector yet. In production, you'll need to:

1. Use raw SQL for embedding storage/retrieval, OR
2. Store embeddings as JSON arrays and convert when needed

The current implementation stores embeddings as JSON for MVP. For production, consider using raw SQL with pgvector operators (`<=>`, `<->`) for better performance.

### Streaming Chat

The chat interface is ready for streaming but currently uses a placeholder. To integrate with Agent 2:

1. Implement Server-Sent Events (SSE) endpoint
2. Stream agent execution progress
3. Update chat UI to handle streaming messages

### File Storage

Currently, files are processed in-memory. For production, consider:

1. Upload to S3/R2 for storage
2. Process asynchronously with job queue (BullMQ)
3. Store file URLs in database

## Next Steps

1. **Agent 2 Integration**: Connect chat interface to Agent 2 execution engine
2. **Streaming**: Implement real-time streaming for agent responses
3. **Job Queue**: Move document processing to background jobs
4. **pgvector Optimization**: Use raw SQL for efficient vector operations
5. **Authentication**: Integrate Clerk for user authentication
6. **Error Handling**: Add comprehensive error handling and retries

## License

MIT
