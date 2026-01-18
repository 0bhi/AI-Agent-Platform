/**
 * ReAct Prompt Templates
 */

import { AgentConfig, AgentState, ReActPromptContext } from "@/lib/types/agent";
import { toolRegistry } from "@/lib/tools/registry";

/**
 * Format scratchpad from execution steps for prompt
 */
export function formatScratchpad(steps: AgentState["scratchpad"]): string {
  if (steps.length === 0) {
    return "";
  }

  const lines: string[] = [];
  for (const step of steps) {
    switch (step.type) {
      case "thought":
        lines.push(`Thought: ${step.content}`);
        break;
      case "action":
        if (step.toolCall) {
          lines.push(`Action: ${step.toolCall.toolName}`);
          lines.push(`Action Input: ${JSON.stringify(step.toolCall.parameters, null, 2)}`);
        }
        break;
      case "observation":
        lines.push(`Observation: ${step.content}`);
        break;
      case "final":
        lines.push(`Final Answer: ${step.content}`);
        break;
    }
    lines.push(""); // Empty line between steps
  }
  return lines.join("\n");
}

/**
 * Format available tools for prompt
 */
export function formatAvailableTools(toolNames: string[]): string {
  const tools = toolRegistry.getTools(toolNames);
  if (tools.length === 0) {
    return "No tools available.";
  }

  const descriptions = tools.map((tool) => {
    return `${tool.name}: ${tool.description}\n  Parameters: ${JSON.stringify(tool.parameters, null, 2)}`;
  });

  return descriptions.join("\n\n");
}

/**
 * Build ReAct system prompt
 */
export function buildReActSystemPrompt(config: AgentConfig, availableTools: string[]): string {
  const toolsDescription = formatAvailableTools(availableTools);

  return `${config.systemPrompt}

You have access to the following tools:
${toolsDescription}

Use the following format for your responses:

Thought: [your reasoning about what to do]
Action: [tool_name]
Action Input: [tool_parameters as JSON]
Observation: [result from tool]

Repeat Thought/Action/Observation until you have enough information to answer.

When you have the final answer, use:
Final Answer: [your final answer to the user's question]

Important rules:
- Always use the Thought/Action/Observation format
- Only use tools that are available (listed above)
- Provide Action Input as valid JSON
- After Observation, continue with Thought about the result
- When you have the answer, use Final Answer and stop
- Maximum 20 iterations allowed`;
}

/**
 * Build ReAct user prompt (initial goal)
 */
export function buildReActUserPrompt(state: AgentState): string {
  let prompt = `Goal: ${state.goal}\n\n`;

  if (state.scratchpad.length > 0) {
    prompt += `Previous steps:\n${formatScratchpad(state.scratchpad)}\n\n`;
  }

  prompt += "Continue with your next thought and action.";

  return prompt;
}

/**
 * Parse LLM response to extract ReAct components
 */
export interface ParsedReActResponse {
  thought?: string;
  action?: {
    toolName: string;
    parameters: Record<string, unknown>;
  };
  observation?: string;
  finalAnswer?: string;
}

/**
 * Parse LLM text response into ReAct format
 * This is a best-effort parser for when function calling isn't used
 */
export function parseReActResponse(text: string): ParsedReActResponse {
  const result: ParsedReActResponse = {};

  // Extract Thought
  const thoughtMatch = text.match(/Thought:\s*(.+?)(?=\n\s*(?:Action|Final Answer|$))/s);
  if (thoughtMatch) {
    result.thought = thoughtMatch[1].trim();
  }

  // Extract Action
  const actionMatch = text.match(/Action:\s*(\w+)/);
  const actionInputMatch = text.match(/Action Input:\s*(\{[\s\S]*?\})/);
  if (actionMatch) {
    let parameters: Record<string, unknown> = {};
    if (actionInputMatch) {
      try {
        parameters = JSON.parse(actionInputMatch[1]);
      } catch {
        // Invalid JSON, try to parse manually
      }
    }
    result.action = {
      toolName: actionMatch[1],
      parameters,
    };
  }

  // Extract Observation
  const observationMatch = text.match(/Observation:\s*(.+?)(?=\n\s*(?:Thought|Action|Final Answer|$))/s);
  if (observationMatch) {
    result.observation = observationMatch[1].trim();
  }

  // Extract Final Answer
  const finalAnswerMatch = text.match(/Final Answer:\s*(.+?)$/s);
  if (finalAnswerMatch) {
    result.finalAnswer = finalAnswerMatch[1].trim();
  }

  return result;
}

