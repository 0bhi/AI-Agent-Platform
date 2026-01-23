# Runtime Engines Architecture

This document explains the runtime engine architecture and how to switch between scratch (learning) and production implementations.

## Overview

The AI Agent Platform supports two types of runtime engines:

1. **Scratch Implementations** (`lib/runtime/scratch/`) - Custom from-scratch implementations for learning
2. **Production Implementations** (`lib/runtime/production/`) - Production-grade implementations using LangChain/LangGraph

## Why Both?

### Scratch Implementations (Learning)

- **Purpose**: Understand how ReAct and agent systems work at a fundamental level
- **Benefits**: 
  - Full control and visibility into the implementation
  - Easy to modify and experiment
  - Great for learning and debugging
- **Use Cases**: Education, experimentation, understanding internals

### Production Implementations

- **Purpose**: Reliable, feature-rich implementations for real applications
- **Benefits**:
  - Battle-tested and maintained
  - Enterprise features (observability, error handling)
  - Access to extensive tool ecosystems
  - Multi-agent workflows
- **Use Cases**: Production deployments, enterprise applications

## Architecture

### Directory Structure

```
lib/runtime/
├── scratch/              # Learning implementations
│   ├── react-engine.ts   # Custom ReAct from scratch
│   └── README.md
│
├── production/           # Production implementations
│   ├── langchain-agent.ts  # LangChain ReActAgentExecutor
│   └── README.md
│
├── shared/              # Common interfaces
│   └── interfaces.ts     # IRuntimeEngine interface
│
├── factory.ts           # Factory for engine creation
├── index.ts            # Main exports
└── README.md           # Documentation
```

### Common Interface

All engines implement `IRuntimeEngine`:

```typescript
interface IRuntimeEngine {
  execute(
    agentConfig: AgentConfig,
    userInput: string,
    context: ExecutionContext
  ): Promise<RuntimeExecutionResult>;
}
```

This allows seamless switching between implementations.

## Usage

### Per-Agent Configuration

Each agent can specify which runtime engine to use:

```typescript
// Create agent with production engine
await prisma.agent.create({
  data: {
    name: "Production Agent",
    runtimeEngine: "production", // Uses LangChain
    // ...
  },
});

// Create agent with scratch engine
await prisma.agent.create({
  data: {
    name: "Learning Agent",
    runtimeEngine: "scratch", // Uses custom ReAct
    // ...
  },
});
```

### Using the Factory

```typescript
import { createRuntimeEngine } from "@/lib/runtime";

// Create engine based on agent's runtimeEngine field
const engine = createRuntimeEngine(agent.runtimeEngine || "production", {
  maxIterations: 20,
  enableStreaming: false,
});

// Execute
const result = await engine.execute(agentConfig, userInput, context);
```

### Direct Usage

```typescript
// Production
import { LangChainAgentExecutor } from "@/lib/runtime/production/langchain-agent";
const executor = new LangChainAgentExecutor({ ... });

// Scratch
import { ReActEngine } from "@/lib/runtime/scratch/react-engine";
const engine = new ReActEngine({ ... });
```

## Switching Between Engines

### Method 1: Per-Agent (Recommended)

Set the `runtimeEngine` field when creating or updating an agent:

```typescript
// Update agent to use scratch engine
await prisma.agent.update({
  where: { id: agentId },
  data: { runtimeEngine: "scratch" },
});
```

### Method 2: Environment Variable

Set a default for all agents:

```bash
# .env
DEFAULT_RUNTIME_ENGINE=production
```

### Method 3: Code-Level

```typescript
// In agent router or service
const engineType = "scratch"; // or "production"
const engine = createRuntimeEngine(engineType, config);
```

## Comparison

| Feature | Scratch | Production |
|---------|---------|------------|
| **Implementation** | Custom from scratch | LangChain/LangGraph |
| **Learning Value** | ⭐⭐⭐⭐⭐ | ⭐⭐ |
| **Production Ready** | ⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Observability** | Basic | LangSmith integration |
| **Error Handling** | Basic | Advanced |
| **Tool Ecosystem** | Custom only | 100+ pre-built tools |
| **Multi-Agent** | No | Yes (LangGraph) |
| **Streaming** | Limited | Native support |
| **Maintenance** | You maintain | Community maintained |
| **Performance** | Good | Optimized |

## Migration

### From Old Structure

The old structure had engines directly in `lib/runtime/`:

**Old:**
- `lib/runtime/react-engine.ts`
- `lib/runtime/langchain-agent.ts`

**New:**
- `lib/runtime/scratch/react-engine.ts`
- `lib/runtime/production/langchain-agent.ts`

**Migration Steps:**

1. **Database Migration**: Run Prisma migration to add `runtimeEngine` field
   ```bash
   npx prisma migrate dev --name add_runtime_engine
   ```

2. **Update Imports**: Change imports from:
   ```typescript
   import { ReActEngine } from "@/lib/runtime/react-engine";
   ```
   To:
   ```typescript
   import { ReActEngine } from "@/lib/runtime/scratch/react-engine";
   // or use factory
   import { createRuntimeEngine } from "@/lib/runtime";
   ```

3. **Update Agent Creation**: Add `runtimeEngine` field:
   ```typescript
   runtimeEngine: "production", // or "scratch"
   ```

## Best Practices

1. **Default to Production**: Use production engines for real applications
2. **Use Scratch for Learning**: Experiment with scratch implementations to understand internals
3. **Per-Agent Selection**: Let each agent choose its engine based on use case
4. **Test Both**: When making changes, test with both implementations
5. **Document Choices**: Note why you chose a particular engine for specific agents

## Examples

### Example 1: Learning Agent

```typescript
// Create an agent specifically for learning/experimentation
const learningAgent = await prisma.agent.create({
  data: {
    name: "Learning Agent",
    runtimeEngine: "scratch", // Use scratch to see how it works
    systemPrompt: "You are a helpful assistant.",
    // ...
  },
});
```

### Example 2: Production Agent

```typescript
// Create a production agent
const productionAgent = await prisma.agent.create({
  data: {
    name: "Production Agent",
    runtimeEngine: "production", // Use LangChain for reliability
    systemPrompt: "You are a helpful assistant.",
    // ...
  },
});
```

### Example 3: A/B Testing

```typescript
// Test both engines with the same agent config
const config = { /* agent config */ };

const scratchResult = await createRuntimeEngine("scratch", config)
  .execute(agentConfig, userInput, context);

const productionResult = await createRuntimeEngine("production", config)
  .execute(agentConfig, userInput, context);

// Compare results
```

## Troubleshooting

### "Unknown runtime engine type"

- Ensure the type is exactly `"scratch"` or `"production"` (case-sensitive)
- Check the agent's `runtimeEngine` field in the database
- Verify the factory has the case for your engine type

### Import Errors

- Use `@/lib/runtime` for factory and main exports
- Use specific paths (`@/lib/runtime/scratch/...`) for direct imports
- Check that the file exists in the correct directory

### Performance Differences

- Production engines are optimized
- Scratch engines prioritize clarity over performance
- Use production for production workloads

## Future Enhancements

- [ ] Add more scratch implementations (different ReAct variants)
- [ ] Add LangGraph workflow engine to production
- [ ] Add runtime engine comparison tool
- [ ] Add metrics for comparing engines
- [ ] Add UI toggle for switching engines

## See Also

- [Runtime Engines README](./lib/runtime/README.md)
- [Scratch Implementations](./lib/runtime/scratch/README.md)
- [Production Implementations](./lib/runtime/production/README.md)

