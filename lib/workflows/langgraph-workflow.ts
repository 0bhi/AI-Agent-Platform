/**
 * LangGraph Workflow System
 * Multi-agent workflow orchestration using LangGraph
 */

import { StateGraph, END, START } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";
import { AgentConfig, ExecutionTrace } from "@/lib/types/agent";
import { createRuntimeEngine } from "@/lib/runtime";

/**
 * Workflow State
 */
export interface WorkflowState {
  messages: BaseMessage[];
  agentConfigs: Record<string, AgentConfig>;
  currentAgentId?: string;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  steps: Array<{
    agentId: string;
    input: string;
    output: string;
    trace?: ExecutionTrace;
  }>;
  error?: string;
}

/**
 * Create a simple workflow graph
 */
export function createSimpleWorkflow(agentConfigs: AgentConfig[]) {
  if (agentConfigs.length === 0) {
    throw new Error("At least one agent config is required");
  }

  // Create state graph with typed state
  const workflow = new StateGraph<WorkflowState>({
    channels: {
      messages: {
        reducer: (x: BaseMessage[], y: BaseMessage[]) => x.concat(y),
        default: () => [],
      },
      agentConfigs: {
        reducer: (x: Record<string, AgentConfig>, y: Record<string, AgentConfig>) => ({ ...x, ...y }),
        default: () => {
          const configs: Record<string, AgentConfig> = {};
          for (const config of agentConfigs) {
            configs[config.id] = config;
          }
          return configs;
        },
      },
      input: {
        reducer: (x: Record<string, unknown>, y: Record<string, unknown>) => ({ ...x, ...y }),
        default: () => ({}),
      },
      output: {
        reducer: (x: Record<string, unknown> | undefined, y: Record<string, unknown> | undefined) => ({ ...(x || {}), ...(y || {}) }),
        default: () => ({}),
      },
      steps: {
        reducer: (x: Array<any>, y: Array<any>) => x.concat(y),
        default: () => [],
      },
    },
  });

  // Add nodes for each agent
  for (const agentConfig of agentConfigs) {
    workflow.addNode(agentConfig.id, async (state: WorkflowState) => {
      // Use production engine for workflows (LangGraph requires LangChain)
      const executor = createRuntimeEngine("production", {
        enableLangSmith: process.env.LANGSMITH_API_KEY !== undefined,
      });

      // Get input from state
      const input = typeof state.input === "string" 
        ? state.input 
        : JSON.stringify(state.input);

      const result = await executor.execute(
        agentConfig,
        input,
        {
          userId: agentConfig.userId,
        }
      );

      return {
        steps: [
          {
            agentId: agentConfig.id,
            input,
            output: result.trace.steps
              .filter((s) => s.type === "final")
              .map((s) => s.content)
              .join("\n") || "No output",
            trace: result.trace,
          },
        ],
        output: {
          [agentConfig.id]: result.trace.steps
            .filter((s) => s.type === "final")
            .map((s) => s.content)
            .join("\n"),
        },
      };
    });
  }

  // Set entry point
  workflow.setEntryPoint(agentConfigs[0]?.id || START);

  // Add edges (simple sequential for now)
  for (let i = 0; i < agentConfigs.length - 1; i++) {
    workflow.addEdge(agentConfigs[i]!.id, agentConfigs[i + 1]!.id);
  }

  // Add final edge to END
  if (agentConfigs.length > 0) {
    workflow.addEdge(agentConfigs[agentConfigs.length - 1]!.id, END);
  }

  return workflow.compile();
}

/**
 * Execute a workflow
 */
export async function executeWorkflow(
  workflowGraph: ReturnType<typeof createSimpleWorkflow>,
  input: Record<string, unknown>
): Promise<WorkflowState> {
  const initialState: WorkflowState = {
    messages: [],
    agentConfigs: {},
    input,
    steps: [],
  };

  const result = await workflowGraph.invoke(initialState);
  return result;
}

