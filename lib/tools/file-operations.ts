/**
 * File Operations Tools - Read and Write files
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";
import * as fs from "fs/promises";
import * as path from "path";

/**
 * File Read Tool
 */
export class FileReadTool extends BaseTool {
  name = "file_read";
  description = "Read the contents of a file from the filesystem. Returns the file content as text.";

  parameters = {
    type: "object",
    properties: {
      filepath: {
        type: "string",
        description: "Path to the file to read (relative to workspace root or absolute path)",
      },
    },
    required: ["filepath"],
  };

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { filepath } = params;

    if (typeof filepath !== "string" || !filepath.trim()) {
      return this.error("Filepath must be a non-empty string");
    }

    // Security: prevent directory traversal (basic check)
    const normalizedPath = path.normalize(filepath);
    if (normalizedPath.startsWith("..")) {
      return this.error("Directory traversal is not allowed");
    }

    try {
      // Resolve path - allow both relative and absolute paths
      const resolvedPath = path.isAbsolute(normalizedPath) ? normalizedPath : path.join(process.cwd(), normalizedPath);

      const content = await fs.readFile(resolvedPath, "utf-8");
      const stats = await fs.stat(resolvedPath);

      return this.success(
        {
          content,
          filepath: normalizedPath,
          size: stats.size,
          modified: stats.mtime.toISOString(),
        },
        {
          filepath: normalizedPath,
          size: stats.size,
        }
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return this.error(`File not found: ${filepath}`);
      }
      if ((error as NodeJS.ErrnoException).code === "EACCES") {
        return this.error(`Permission denied: ${filepath}`);
      }
      return this.error(`Failed to read file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

/**
 * File Write Tool
 */
export class FileWriteTool extends BaseTool {
  name = "file_write";
  description = "Write content to a file. Creates the file if it doesn't exist, overwrites if it does.";

  parameters = {
    type: "object",
    properties: {
      filepath: {
        type: "string",
        description: "Path to the file to write (relative to workspace root or absolute path)",
      },
      content: {
        type: "string",
        description: "Content to write to the file",
      },
    },
    required: ["filepath", "content"],
  };

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { filepath, content } = params;

    if (typeof filepath !== "string" || !filepath.trim()) {
      return this.error("Filepath must be a non-empty string");
    }

    if (typeof content !== "string") {
      return this.error("Content must be a string");
    }

    // Security: prevent directory traversal
    const normalizedPath = path.normalize(filepath);
    if (normalizedPath.startsWith("..")) {
      return this.error("Directory traversal is not allowed");
    }

    try {
      // Resolve path
      const resolvedPath = path.isAbsolute(normalizedPath) ? normalizedPath : path.join(process.cwd(), normalizedPath);

      // Ensure directory exists
      const dir = path.dirname(resolvedPath);
      await fs.mkdir(dir, { recursive: true });

      // Write file
      await fs.writeFile(resolvedPath, content, "utf-8");
      const stats = await fs.stat(resolvedPath);

      return this.success(
        {
          filepath: normalizedPath,
          size: stats.size,
          written: stats.mtime.toISOString(),
        },
        {
          filepath: normalizedPath,
          size: stats.size,
        }
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EACCES") {
        return this.error(`Permission denied: ${filepath}`);
      }
      return this.error(`Failed to write file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

