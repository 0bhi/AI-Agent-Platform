# AI Agent Platform

A full-stack AI agent platform with ReAct runtime engine, RAG (Retrieval-Augmented Generation) capabilities, and a modern web interface. Build, configure, and deploy AI agents that can reason, use tools, and access knowledge bases through natural language.

## 🚀 Features

### Agent Runtime
- **ReAct Loop**: Think → Act → Observe reasoning cycle
- **Tool System**: Extensible tool registry with 8+ built-in tools
- **Multi-Model Support**: Groq LLM models (Llama 3.3, Llama 3.1, Mixtral)
- **Execution Tracing**: Full visibility into agent reasoning steps
- **Token & Cost Tracking**: Monitor usage per execution

### Built-in Tools
- 🌐 **Web Search**: Search the web using Tavily API
- 🧮 **Calculator**: Mathematical operations and calculations
- 📚 **Knowledge Base**: RAG-powered document search
- 💻 **Code Executor**: Execute Python/JavaScript code (E2B)
- 📄 **File Operations**: Read and write files
- 🔌 **API Caller**: Make REST API calls
- 📦 **Artifacts**: Save generated content

### RAG Pipeline
- **Document Ingestion**: Support for PDF, Markdown, Text, and Code files
- **Semantic Chunking**: Intelligent text splitting (512 tokens, 50 overlap)
- **Vector Embeddings**: OpenAI ada-002 embeddings (1536 dimensions)
- **Hybrid Search**: 70% vector similarity + 30% keyword matching
- **Knowledge Base Integration**: Query uploaded documents in real-time

### User Interface
- **Agent Management**: Create, configure, and manage AI agents
- **Chat Interface**: Interactive chat with markdown rendering
- **Document Management**: Upload and manage knowledge base documents
- **Execution Traces**: View complete reasoning loops
- **Real-time Updates**: Live status and progress tracking

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **UI**: React, TypeScript, Tailwind CSS
- **Components**: shadcn/ui (Radix UI primitives)
- **State Management**: TanStack Query
- **API Client**: tRPC for type-safe APIs

### Backend
- **API**: tRPC with Next.js API routes
- **Database**: PostgreSQL with pgvector extension
- **ORM**: Prisma
- **Authentication**: NextAuth.js
- **AI SDK**: Vercel AI SDK

### AI & ML
- **LLM**: Groq (Llama 3.3 70B, Llama 3.1 8B, Mixtral 8x7B)
- **Embeddings**: OpenAI ada-002
- **Vector Database**: pgvector
- **Runtime**: Custom ReAct engine implementation

## 📋 Prerequisites

- **Node.js** 18+ and npm
- **PostgreSQL** 14+ with pgvector extension
- **API Keys**:
  - Groq API key (for LLM)
  - OpenAI API key (for embeddings)
  - Tavily API key (for web search, optional)

## 🚦 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/ai-agent-platform.git
cd ai-agent-platform
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ai_agent_platform"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# AI Services
GROQ_API_KEY="gsk_..."
OPENAI_API_KEY="sk-..."

# Optional: Web Search
TAVILY_API_KEY="..."

# Optional: Code Execution
E2B_API_KEY="..."
```

### 4. Database Setup

Ensure PostgreSQL has the `pgvector` extension:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Then initialize the database:

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
ai-agent-platform/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── auth/            # NextAuth authentication
│   │   └── trpc/            # tRPC API endpoint
│   ├── agents/              # Agent management pages
│   ├── chat/                # Chat interface pages
│   └── documents/           # Document management pages
├── components/               # React components
│   ├── ui/                  # shadcn/ui components
│   ├── agents/              # Agent-related components
│   ├── chat/                # Chat components
│   └── layout/              # Layout components
├── lib/                      # Core libraries
│   ├── runtime/             # ReAct runtime engine
│   ├── tools/               # Tool implementations
│   ├── rag/                 # RAG pipeline
│   ├── llm/                 # LLM client abstraction
│   └── types/               # TypeScript types
├── server/                   # Backend code
│   └── api/                 # tRPC routers
│       └── routers/         # API route handlers
└── prisma/                   # Database schema
    └── schema.prisma
```

## 🔧 Core Concepts

### Agent Configuration

Agents are configured with:
- **System Prompt**: Defines agent behavior and capabilities
- **Model**: Choose from Groq LLM models
- **Tools**: Enable/disable specific tools
- **Parameters**: Temperature, max tokens, etc.

### ReAct Loop

The ReAct (Reasoning and Acting) loop enables agents to:
1. **Think**: Reason about the current situation
2. **Act**: Use tools to gather information or perform actions
3. **Observe**: Process tool results
4. **Repeat**: Continue until the goal is achieved

### Tool System

Tools extend agent capabilities:
- **Information Retrieval**: Web search, knowledge base search
- **Computation**: Calculator, code execution
- **I/O Operations**: File read/write, API calls
- **Generation**: Create artifacts and save content

### RAG Pipeline

The RAG pipeline enables agents to access private knowledge:
1. Upload documents (PDF, markdown, text, code)
2. Documents are chunked and embedded
3. Vectors stored in PostgreSQL with pgvector
4. Agents query the knowledge base during execution
5. Relevant chunks injected into agent context

## 📊 Database Schema

Key tables:
- **Users**: User accounts and authentication
- **Agents**: AI agent configurations
- **AgentTools**: Tool enablement per agent
- **Documents**: Uploaded knowledge base documents
- **DocumentChunks**: Text chunks with vector embeddings
- **ChatSessions**: Chat conversations with agents
- **Messages**: Chat messages with tool call traces
- **Executions**: Agent execution traces and metrics

## 🎯 Usage Examples

### Creating an Agent

```typescript
// Agent with web search and calculator
{
  name: "Research Assistant",
  systemPrompt: "You are a helpful research assistant...",
  model: "llama-3.3-70b-versatile",
  tools: ["web_search", "calculator", "create_artifact"],
  temperature: 0.7,
  maxTokens: 4096
}
```

### Example Tasks

- **Research**: "Research the latest AI trends and summarize top 5 findings"
- **Calculations**: "Calculate compound interest on a $10K investment at 7% for 10 years"
- **Analysis**: "Analyze the carbon footprint of data centers and calculate offset costs"
- **Knowledge Base**: "Search my documents for information about X and summarize"

## 🔐 Authentication

The platform uses NextAuth.js for authentication with:
- Email/password registration
- Session management
- Protected API routes
- User-specific agent isolation

## 🧪 Development

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Database migrations
npm run db:migrate

# Prisma Studio (database GUI)
npm run db:studio
```

## 📝 API Reference

### tRPC Procedures

**Agents**
- `agent.list` - List all user's agents
- `agent.getById` - Get agent configuration
- `agent.create` - Create new agent
- `agent.update` - Update agent
- `agent.delete` - Delete agent
- `agent.execute` - Execute agent with ReAct loop

**Documents**
- `document.list` - List documents
- `document.upload` - Upload document for RAG
- `document.delete` - Delete document

**Chat**
- `chat.listSessions` - List chat sessions
- `chat.getSession` - Get session with messages
- `chat.createSession` - Create new session
- `chat.addMessage` - Add message

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- LLM powered by [Groq](https://groq.com/)
- Vector embeddings by [OpenAI](https://openai.com/)
