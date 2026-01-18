/**
 * Create Artifact Tool - Save generated content as artifacts
 */

import { BaseTool } from "./base-tool";
import { ToolExecutionContext, ToolExecutionResult } from "@/lib/types/tool";
import * as crypto from "crypto";
import * as path from "path";
import * as fs from "fs/promises";

export class CreateArtifactTool extends BaseTool {
  name = "create_artifact";
  description =
    "Create and save an artifact (generated content such as code, text, JSON, etc.). Artifacts are saved to the artifacts directory and can be referenced later.";

  parameters = {
    type: "object",
    properties: {
      type: {
        type: "string",
        enum: ["code", "text", "json", "markdown", "other"],
        description: "Type of artifact",
      },
      filename: {
        type: "string",
        description: "Filename for the artifact (optional, will be auto-generated if not provided)",
      },
      content: {
        type: "string",
        description: "Content to save as artifact",
      },
    },
    required: ["type", "content"],
  };

  async execute(params: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolExecutionResult> {
    const { type, filename, content } = params;

    if (typeof type !== "string" || !["code", "text", "json", "markdown", "other"].includes(type)) {
      return this.error("Type must be one of: code, text, json, markdown, other");
    }

    if (typeof content !== "string") {
      return this.error("Content must be a string");
    }

    try {
      // Generate filename if not provided
      let artifactFilename: string;
      if (typeof filename === "string" && filename.trim()) {
        artifactFilename = filename.trim();
      } else {
        const timestamp = Date.now();
        const hash = crypto.createHash("md5").update(content).digest("hex").substring(0, 8);
        const extension = this.getExtensionForType(type);
        artifactFilename = `artifact-${timestamp}-${hash}${extension}`;
      }

      // Ensure artifacts directory exists
      const artifactsDir = path.join(process.cwd(), "artifacts");
      await fs.mkdir(artifactsDir, { recursive: true });

      // Create full path
      const artifactPath = path.join(artifactsDir, artifactFilename);

      // Write artifact
      await fs.writeFile(artifactPath, content, "utf-8");
      const stats = await fs.stat(artifactPath);

      // Generate artifact ID (could be used for database storage)
      const artifactId = crypto.createHash("sha256").update(artifactPath + stats.mtime.toISOString()).digest("hex");

      const result = {
        id: artifactId,
        type,
        filename: artifactFilename,
        filepath: artifactPath,
        size: stats.size,
        createdAt: new Date().toISOString(),
        url: `/artifacts/${artifactFilename}`, // Relative URL for serving
      };

      return this.success(result, {
        artifactId,
        type,
        filename: artifactFilename,
        size: stats.size,
      });
    } catch (error) {
      return this.error(`Failed to create artifact: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private getExtensionForType(type: string): string {
    const extensions: Record<string, string> = {
      code: ".js",
      text: ".txt",
      json: ".json",
      markdown: ".md",
      other: ".txt",
    };
    return extensions[type] || ".txt";
  }
}

