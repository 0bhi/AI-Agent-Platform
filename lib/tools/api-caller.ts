/**
 * API Caller Tool - Execute REST API calls
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";

export class APICallerTool extends BaseTool {
  name = "api_caller";
  description = "Make HTTP GET or POST requests to REST APIs. Returns the response data from the API endpoint.";

  parameters = {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        description: "The API endpoint URL to call",
      },
      method: {
        type: "string",
        enum: ["GET", "POST"],
        description: "HTTP method to use (default: GET)",
        default: "GET",
      },
      headers: {
        type: "object",
        description: "HTTP headers to include in the request (optional)",
        additionalProperties: {
          type: "string",
        },
      },
      body: {
        type: "object",
        description: "Request body for POST requests (optional, will be JSON stringified)",
      },
      timeout: {
        type: "number",
        description: "Request timeout in milliseconds (default: 30000)",
        minimum: 1000,
        maximum: 120000,
      },
    },
    required: ["url"],
  };

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { url, method = "GET", headers = {}, body, timeout = 30000 } = params;

    if (typeof url !== "string" || !url.trim()) {
      return this.error("URL must be a non-empty string");
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return this.error(`Invalid URL format: ${url}`);
    }

    const httpMethod = typeof method === "string" ? method.toUpperCase() : "GET";
    if (!["GET", "POST"].includes(httpMethod)) {
      return this.error("Method must be GET or POST");
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), typeof timeout === "number" ? timeout : 30000);

      const fetchOptions: RequestInit = {
        method: httpMethod,
        headers:
          typeof headers === "object" && headers !== null && !Array.isArray(headers)
            ? (headers as Record<string, string>)
            : {},
        signal: controller.signal,
      };

      // Add body for POST requests
      if (httpMethod === "POST" && body !== undefined) {
        if (typeof body === "object") {
          fetchOptions.headers = {
            ...fetchOptions.headers,
            "Content-Type": "application/json",
          };
          fetchOptions.body = JSON.stringify(body);
        } else if (typeof body === "string") {
          fetchOptions.body = body;
        }
      }

      const startTime = Date.now();
      const response = await fetch(url, fetchOptions);
      const duration = Date.now() - startTime;

      clearTimeout(timeoutId);

      // Read response
      const contentType = response.headers.get("content-type") || "";
      let responseData: unknown;

      if (contentType.includes("application/json")) {
        responseData = await response.json();
      } else {
        const text = await response.text();
        try {
          responseData = JSON.parse(text);
        } catch {
          responseData = text;
        }
      }

      const result = {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
        duration,
      };

      return this.success(result, {
        url,
        method: httpMethod,
        status: response.status,
        duration,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return this.error(`Request timeout after ${timeout}ms`);
      }
      return this.error(`API call failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

