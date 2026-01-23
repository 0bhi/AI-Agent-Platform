# Scratch Implementations (Learning)

This directory contains custom implementations built from scratch for educational purposes.

## Purpose

These implementations are designed to help you understand how AI agent systems work at a fundamental level. They demonstrate core concepts like:

- ReAct (Reasoning + Acting) loops
- Tool execution and orchestration
- State management
- LLM integration

## Current Implementations

### `react-engine.ts`

A custom ReAct engine built from scratch that implements the Think → Act → Observe loop.

**Key Features:**
- Text-based tool calling (parsing LLM responses)
- Manual state management
- Custom prompt engineering
- Step-by-step execution tracking

**Use Cases:**
- Learning how ReAct works internally
- Understanding agent execution flow
- Debugging and experimentation
- Custom modifications

**When NOT to use:**
- Production deployments (use `production/langchain-agent.ts` instead)
- Multi-agent workflows
- Advanced features like streaming, LangSmith integration

## Learning Path

1. Start with `react-engine.ts` to understand the basics
2. Compare with `production/langchain-agent.ts` to see production patterns
3. Experiment with modifications
4. Build your own implementations

## Notes

- These implementations may have bugs or edge cases
- Performance may not be optimized
- They're meant for learning, not production use
- Always use production implementations for real applications

