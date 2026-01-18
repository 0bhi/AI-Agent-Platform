/**
 * Embedding generation using OpenAI ada-002
 */

import OpenAI from "openai"

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const EMBEDDING_MODEL = "text-embedding-ada-002"
const EMBEDDING_DIMENSIONS = 1536
const BATCH_SIZE = 100 // OpenAI allows up to 2048 inputs per batch

/**
 * Generate embeddings for text chunks
 */
export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return []
  }

  // Handle rate limits by batching
  const batches: string[][] = []
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    batches.push(texts.slice(i, i + BATCH_SIZE))
  }

  const allEmbeddings: number[][] = []

  for (const batch of batches) {
    try {
      const response = await openai.embeddings.create({
        model: EMBEDDING_MODEL,
        input: batch,
      })

      const batchEmbeddings = response.data.map((item) => item.embedding)
      allEmbeddings.push(...batchEmbeddings)

      // Rate limit handling: wait a bit between batches
      if (batches.length > 1) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    } catch (error) {
      console.error("Error generating embeddings:", error)
      throw new Error(`Failed to generate embeddings: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  return allEmbeddings
}

/**
 * Generate single embedding
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const embeddings = await generateEmbeddings([text])
  return embeddings[0]!
}

export { EMBEDDING_DIMENSIONS }

