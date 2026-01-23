# Runtime Engines

This directory contains the runtime engine implementations for the AI Agent Platform. The structure is designed to easily switch between **scratch implementations** (for learning) and **production implementations** (using LangChain/LangGraph).

## Directory Structure

```
lib/runtime/
├── scratch/              # Custom from-scratch implementations (for learning)
│   ├── react-engine.ts   # Custom ReAct engine implementation
│   └── README.md         # Documentation for scratch implementations
│
├── production/          # Production-grade implementations
│   ├── langchain-agent.ts  # LangChain-based agent executor
│   └── README.md        # Documentation for production implementations
│
├── shared/              # Shared interfaces and types
│   └── interfaces.ts    # Common interfaces for all engines
│
├── factory.ts           # Factory pattern for creating engines
├── index.ts             # Main exports
└── README.md            # This file
```

## Quick Start

### Using the Factory (Recommended)

```typescript
import { createRuntimeEngine } from "@/lib/runtime";

// Create a production engine (default)
const engine = createRuntimeEngine("production", {
  maxIterations: 20,
  enableStreaming: false,
});

// Or create a scratch engine for learning
const scratchEngine = createRuntimeEngine("scratch", {
  maxIterations: 20,
});

// Execute an agent
const result = await engine.execute(agentConfig, userInput, {
  userId: "user123",
  sessionId: "session456",
});
```

### Direct Usage

```typescript
// Production implementation
import { LangChainAgentExecutor } from "@/lib/runtime/production/langchain-agent";

const executor = new LangChainAgentExecutor({
  maxIterations: 20,
  enableLangSmith: true,
});

// Scratch implementation
import { ReActEngine } from "@/lib/runtime/scratch/react-engine";

const engine = new ReActEngine({
  maxIterations: 20,
});
```

## Choosing an Implementation

### Use Production (`production`) When:

- ✅ Deploying to production
- ✅ Need reliability and error handling
- ✅ Want observability (LangSmith)
- ✅ Need access to 100+ pre-built tools
- ✅ Building multi-agent workflows
- ✅ Require streaming support

### Use Scratch (`scratch`) When:

- ✅ Learning how ReAct works
- ✅ Experimenting with custom modifications
- ✅ Debugging agent behavior
- ✅ Understanding the fundamentals
- ✅ Building your own implementation
- ✅ Educational purposes

## Per-Agent Configuration

Each agent can specify which runtime engine to use via the `runtimeEngine` field:

```typescript
// In your agent creation
await prisma.agent.create({
  data: {
    name: "My Agent",
    runtimeEngine: "production", // or "scratch"
    // ... other fields
  },
});
```

The agent router will automatically use the specified engine when executing.

## Environment Variables

You can set a default runtime engine via environment variable:

```bash
# .env
DEFAULT_RUNTIME_ENGINE=production  # or "scratch"
```

## Architecture

### Common Interface

All runtime engines implement the `IRuntimeEngine` interface:

```typescript
interface IRuntimeEngine {
  execute(
    agentConfig: AgentConfig,
    userInput: string,
    context: ExecutionContext
  ): Promise<RuntimeExecutionResult>;
}
```

This ensures that engines can be swapped without changing the calling code.

### Factory Pattern

The `RuntimeEngineFactory` provides:

- **Type-safe engine creation**
- **Default engine selection**
- **Engine metadata**
- **Easy switching between implementations**

## Migration Guide

### From Old Structure

If you were using the old structure with direct imports:

**Before:**
```typescript
import { ReActEngine } from "@/lib/runtime/react-engine";
import { LangChainAgentExecutor } from "@/lib/runtime/langchain-agent";
```

**After:**
```typescript
import { createRuntimeEngine } from "@/lib/runtime";
// or
import { ReActEngine } from "@/lib/runtime/scratch/react-engine";
import { LangChainAgentExecutor } from "@/lib/runtime/production/langchain-agent";
```

### Updating Agents

1. Run the database migration to add the `runtimeEngine` field
2. Existing agents will default to `"production"`
3. Update agents as needed via the API or UI

## Adding New Implementations

To add a new runtime engine:

1. **Create the implementation** in the appropriate directory:
   - `scratch/` for learning implementations
   - `production/` for production implementations

2. **Implement the `IRuntimeEngine` interface**:
   ```typescript
   import type { IRuntimeEngine } from "../shared/interfaces";
   
   export class MyEngine implements IRuntimeEngine {
     async execute(...) { ... }
   }
   ```

3. **Add to factory** (`factory.ts`):
   ```typescript
   case "my-engine":
     return new MyEngine(config);
   ```

4. **Export from index** (`index.ts`):
   ```typescript
   export { MyEngine } from "./my-directory/my-engine";
   ```

## Best Practices

1. **Always use the factory** for runtime engine creation
2. **Use production engines** for real applications
3. **Use scratch engines** for learning and experimentation
4. **Set per-agent runtime engine** based on use case
5. **Test both implementations** when making changes

## Troubleshooting

### Engine Not Found

If you get an "Unknown runtime engine type" error:

1. Check that the type is either `"scratch"` or `"production"`
2. Ensure the factory has the case for your engine type
3. Verify the agent's `runtimeEngine` field in the database

### Import Errors

If imports fail:

1. Check that you're using the correct path
2. Use `@/lib/runtime` for the main exports
3. Use specific paths for direct imports

### Performance Issues

- Production engines are optimized for performance
- Scratch engines may be slower (by design)
- Use production for production workloads

## Further Reading

- [Scratch Implementations README](./scratch/README.md)
- [Production Implementations README](./production/README.md)
- [Shared Interfaces](./shared/interfaces.ts)
- [Factory Implementation](./factory.ts)

