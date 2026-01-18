-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Note: Run this migration before applying Prisma migrations
-- The extension needs to be enabled in PostgreSQL before Prisma can use vector types

