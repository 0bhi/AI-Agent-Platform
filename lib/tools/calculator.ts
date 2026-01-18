/**
 * Calculator Tool - Math operations
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";

export class CalculatorTool extends BaseTool {
  name = "calculator";
  description = "Perform mathematical calculations including add, subtract, multiply, divide, power, and square root operations";

  parameters = {
    type: "object",
    properties: {
      operation: {
        type: "string",
        enum: ["add", "subtract", "multiply", "divide", "power", "sqrt"],
        description: "The mathematical operation to perform",
      },
      a: {
        type: "number",
        description: "First number (or number for sqrt)",
      },
      b: {
        type: "number",
        description: "Second number (not required for sqrt)",
      },
    },
    required: ["operation", "a"],
  };

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { operation, a, b } = params;

    if (typeof operation !== "string") {
      return this.error("Operation must be a string");
    }

    if (typeof a !== "number") {
      return this.error("Parameter 'a' must be a number");
    }

    let result: number;

    try {
      switch (operation) {
        case "add":
          if (typeof b !== "number") {
            return this.error("Parameter 'b' must be a number for add operation");
          }
          result = a + b;
          break;

        case "subtract":
          if (typeof b !== "number") {
            return this.error("Parameter 'b' must be a number for subtract operation");
          }
          result = a - b;
          break;

        case "multiply":
          if (typeof b !== "number") {
            return this.error("Parameter 'b' must be a number for multiply operation");
          }
          result = a * b;
          break;

        case "divide":
          if (typeof b !== "number") {
            return this.error("Parameter 'b' must be a number for divide operation");
          }
          if (b === 0) {
            return this.error("Division by zero is not allowed");
          }
          result = a / b;
          break;

        case "power":
          if (typeof b !== "number") {
            return this.error("Parameter 'b' must be a number for power operation");
          }
          result = Math.pow(a, b);
          break;

        case "sqrt":
          if (a < 0) {
            return this.error("Cannot calculate square root of negative number");
          }
          result = Math.sqrt(a);
          break;

        default:
          return this.error(`Unknown operation: ${operation}`);
      }

      return this.success(result, {
        operation,
        a,
        b: operation !== "sqrt" ? b : undefined,
      });
    } catch (error) {
      return this.error(`Calculation error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

