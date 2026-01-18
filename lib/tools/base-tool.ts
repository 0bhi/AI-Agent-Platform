/**
 * Base Tool Implementation
 */

import { ITool, ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";
import { JSONSchema7 } from "json-schema";
import { validateParameters } from "./validator";

export abstract class BaseTool implements ITool {
  abstract name: string;
  abstract description: string;
  abstract parameters: JSONSchema7;

  abstract execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult>;

  validate(params: Record<string, unknown>): { valid: boolean; errors?: string[] } {
    return validateParameters(params, this.parameters);
  }

  /**
   * Helper to create success result
   */
  protected success(result: unknown, metadata?: Record<string, unknown>): ToolExecutionResult {
    return {
      success: true,
      result,
      metadata,
    };
  }

  /**
   * Helper to create error result
   */
  protected error(error: string, metadata?: Record<string, unknown>): ToolExecutionResult {
    return {
      success: false,
      error,
      metadata,
    };
  }
}

