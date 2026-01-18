import { z } from "zod"
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc"
import { prisma } from "@/lib/db"
import { extractTextFromFile, determineFileType, validateFileSize } from "@/lib/rag/ingestion"
import { chunkText } from "@/lib/rag/chunking"
import { generateEmbeddings } from "@/lib/rag/embeddings"
import { retrieveChunks } from "@/lib/rag/retrieval"

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const documents = await ctx.prisma.document.findMany({
      where: {
        agent: {
          userId: ctx.userId,
        },
      },
      include: {
        agent: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            chunks: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return documents
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const document = await ctx.prisma.document.findFirst({
        where: {
          id: input.id,
          agent: {
            userId: ctx.userId,
          },
        },
        include: {
          agent: true,
          chunks: {
            orderBy: { chunkIndex: "asc" },
          },
        },
      })

      if (!document) {
        throw new Error("Document not found")
      }

      return document
    }),

  upload: protectedProcedure
    .input(
      z.object({
        agentId: z.string(),
        name: z.string(),
        fileData: z.string(), // Base64 encoded file
        fileName: z.string(),
        contentType: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify agent ownership
      const agent = await ctx.prisma.agent.findFirst({
        where: {
          id: input.agentId,
          userId: ctx.userId,
        },
      })

      if (!agent) {
        throw new Error("Agent not found")
      }

      // Decode file
      const fileBuffer = Buffer.from(input.fileData, "base64")
      const fileType = determineFileType(input.fileName, input.contentType)

      // Create document record
      const document = await ctx.prisma.document.create({
        data: {
          agentId: input.agentId,
          name: input.name,
          type: fileType,
          status: "processing",
        },
      })

      // Process document asynchronously (in production, use a job queue)
      processDocument(document.id, fileBuffer, fileType, input.name).catch(
        (error) => {
          console.error(`Error processing document ${document.id}:`, error)
          // Update status to error
          prisma.document
            .update({
              where: { id: document.id },
              data: { status: "error" },
            })
            .catch(console.error)
        }
      )

      return document
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const document = await ctx.prisma.document.findFirst({
        where: {
          id: input.id,
          agent: {
            userId: ctx.userId,
          },
        },
      })

      if (!document) {
        throw new Error("Document not found")
      }

      // Delete document (chunks will be cascade deleted)
      await ctx.prisma.document.delete({
        where: { id: input.id },
      })

      return { success: true }
    }),

  chunks: createTRPCRouter({
    retrieve: protectedProcedure
      .input(
        z.object({
          query: z.string(),
          agentId: z.string().optional(),
          documentId: z.string().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        // Verify agent ownership if agentId provided
        if (input.agentId) {
          const agent = await ctx.prisma.agent.findFirst({
            where: {
              id: input.agentId,
              userId: ctx.userId,
            },
          })

          if (!agent) {
            throw new Error("Agent not found")
          }
        }

        // Verify document ownership if documentId provided
        if (input.documentId) {
          const document = await ctx.prisma.document.findFirst({
            where: {
              id: input.documentId,
              agent: {
                userId: ctx.userId,
              },
            },
          })

          if (!document) {
            throw new Error("Document not found")
          }
        }

        const chunks = await retrieveChunks(
          input.query,
          input.agentId,
          input.documentId
        )

        return chunks
      }),
  }),
})

/**
 * Process document: extract text, chunk, generate embeddings, store
 */
async function processDocument(
  documentId: string,
  fileBuffer: Buffer,
  fileType: string,
  fileName: string
): Promise<void> {
  try {
    // Extract text from file
    const text = await extractTextFromFile(fileBuffer, fileType as any)

    if (!text || text.trim().length === 0) {
      throw new Error("No text content extracted from file")
    }

    // Chunk text
    const chunks = chunkText(text)

    if (chunks.length === 0) {
      throw new Error("No chunks created from text")
    }

    // Generate embeddings for all chunks
    const chunkTexts = chunks.map((c) => c.content)
    const embeddings = await generateEmbeddings(chunkTexts)

    if (embeddings.length !== chunks.length) {
      throw new Error("Embedding count mismatch")
    }

    // Store chunks with embeddings
    // Note: In production, you'd need to handle pgvector format properly
    // For MVP, we'll store as JSON array (Prisma doesn't fully support pgvector yet)
    await prisma.documentChunk.createMany({
      data: chunks.map((chunk, index) => ({
        documentId,
        content: chunk.content,
        embedding: embeddings[index] as any, // Store as JSON for now
        chunkIndex: index,
        metadata: {
          startIndex: chunk.startIndex,
          endIndex: chunk.endIndex,
          fileType,
          fileName,
        },
      })),
    })

    // Update document status to ready
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "ready" },
    })
  } catch (error) {
    console.error(`Error processing document ${documentId}:`, error)
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "error" },
    })
    throw error
  }
}

