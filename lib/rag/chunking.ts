/**
 * Chunking system for RAG pipeline
 * Implements semantic chunking with token-based sizing and overlap
 */

const CHUNK_SIZE = 512 // tokens
const OVERLAP = 50 // tokens

/**
 * Approximate token count (rough estimate: 1 token ≈ 4 characters for English)
 * For production, use a proper tokenizer like tiktoken
 */
function approximateTokenCount(text: string): number {
  return Math.ceil(text.length / 4)
}

/**
 * Split text into chunks with overlap
 * Uses simple sentence-based splitting for now (can be enhanced with semantic boundaries)
 */
export function chunkText(
  text: string,
  chunkSizeTokens: number = CHUNK_SIZE,
  overlapTokens: number = OVERLAP
): Array<{ content: string; startIndex: number; endIndex: number }> {
  const chunks: Array<{ content: string; startIndex: number; endIndex: number }> = []
  let currentIndex = 0

  while (currentIndex < text.length) {
    const chunkStart = currentIndex
    let chunkEnd = chunkStart
    let chunkTokens = 0

    // Collect tokens until we reach chunk size
    while (chunkEnd < text.length && chunkTokens < chunkSizeTokens) {
      const remaining = text.slice(chunkEnd)
      // Try to break at sentence boundary for better semantic chunks
      const sentenceMatch = remaining.match(/[.!?]\s+/)
      
      if (sentenceMatch) {
        const sentenceEnd = chunkEnd + sentenceMatch.index! + sentenceMatch[0].length
        const sentence = text.slice(chunkEnd, sentenceEnd)
        const sentenceTokens = approximateTokenCount(sentence)

        if (chunkTokens + sentenceTokens <= chunkSizeTokens) {
          chunkEnd = sentenceEnd
          chunkTokens += sentenceTokens
        } else {
          // Sentence too large, break mid-sentence
          const remainingTokens = chunkSizeTokens - chunkTokens
          const remainingChars = remainingTokens * 4
          chunkEnd = Math.min(chunkEnd + remainingChars, text.length)
          chunkTokens = chunkSizeTokens
          break
        }
      } else {
        // No sentence boundary, break at character limit
        const remainingTokens = chunkSizeTokens - chunkTokens
        const remainingChars = remainingTokens * 4
        chunkEnd = Math.min(chunkEnd + remainingChars, text.length)
        chunkTokens = approximateTokenCount(text.slice(chunkStart, chunkEnd))
        break
      }
    }

    if (chunkEnd > chunkStart) {
      chunks.push({
        content: text.slice(chunkStart, chunkEnd).trim(),
        startIndex: chunkStart,
        endIndex: chunkEnd,
      })

      // Move to next chunk with overlap
      const overlapChars = overlapTokens * 4
      currentIndex = Math.max(chunkEnd - overlapChars, chunkStart + 1)
    } else {
      // Ensure progress
      currentIndex++
    }
  }

  return chunks
}

