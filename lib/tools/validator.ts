/**
 * Tool Parameter Validator using JSON Schema
 */

import { JSONSchema7 } from "json-schema";
import Ajv, { ValidateFunction } from "ajv";
import addFormats from "ajv-formats";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

/**
 * Validate parameters against JSON Schema
 */
export function validateParameters(params: Record<string, unknown>, schema: JSONSchema7): {
  valid: boolean;
  errors?: string[];
} {
  try {
    // Compile schema if not already compiled
    const validate: ValidateFunction = ajv.compile(schema);
    const valid = validate(params);

    if (!valid && validate.errors) {
      const errors = validate.errors.map(
        (err) => `${err.instancePath || "root"} ${err.message}${err.params ? ` (${JSON.stringify(err.params)})` : ""}`
      );
      return { valid: false, errors };
    }

    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      errors: [`Schema validation error: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
}

