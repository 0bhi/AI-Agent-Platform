/**
 * Document ingestion - extract text from various file types
 */

import pdfParse from "pdf-parse"

export type FileType = "pdf" | "markdown" | "text" | "javascript" | "typescript" | "python" | "json" | "other"

/**
 * Extract text content from file based on type
 */
export async function extractTextFromFile(
  file: File | Buffer,
  fileType: FileType
): Promise<string> {
  if (fileType === "pdf") {
    const buffer = file instanceof File ? Buffer.from(await file.arrayBuffer()) : file
    const data = await pdfParse(buffer)
    return data.text
  }

  if (fileType === "markdown" || fileType === "text") {
    if (file instanceof File) {
      return await file.text()
    }
    return file.toString("utf-8")
  }

  // For code files, just read as text
  if (
    fileType === "javascript" ||
    fileType === "typescript" ||
    fileType === "python" ||
    fileType === "json" ||
    fileType === "other"
  ) {
    if (file instanceof File) {
      return await file.text()
    }
    return file.toString("utf-8")
  }

  throw new Error(`Unsupported file type: ${fileType}`)
}

/**
 * Determine file type from filename or content type
 */
export function determineFileType(
  filename: string,
  contentType?: string
): FileType {
  const extension = filename.split(".").pop()?.toLowerCase()

  if (extension === "pdf") return "pdf"
  if (extension === "md" || extension === "markdown") return "markdown"
  if (extension === "txt") return "text"
  if (extension === "js" || extension === "jsx") return "javascript"
  if (extension === "ts" || extension === "tsx") return "typescript"
  if (extension === "py") return "python"
  if (extension === "json") return "json"

  // Fallback to content type
  if (contentType?.includes("pdf")) return "pdf"
  if (contentType?.includes("markdown") || contentType?.includes("text/markdown")) return "markdown"
  if (contentType?.includes("text/plain")) return "text"
  if (contentType?.includes("javascript")) return "javascript"
  if (contentType?.includes("typescript")) return "typescript"

  return "other"
}

/**
 * Validate file size (max 10MB for MVP)
 */
export function validateFileSize(file: File): void {
  const MAX_SIZE = 10 * 1024 * 1024 // 10MB
  if (file.size > MAX_SIZE) {
    throw new Error(`File size exceeds maximum of ${MAX_SIZE / 1024 / 1024}MB`)
  }
}

