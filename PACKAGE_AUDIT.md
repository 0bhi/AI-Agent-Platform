# Package Dependency Audit

This document lists all external packages used in the codebase and verifies they are present in `package.json`.

## ✅ All Dependencies Found in package.json

### Authentication & Security
- ✅ `next-auth` - Authentication framework
- ✅ `@next-auth/prisma-adapter` - NextAuth Prisma adapter
- ✅ `bcryptjs` - Password hashing
- ✅ `@types/bcryptjs` - TypeScript types for bcryptjs (devDependency)

### Database & ORM
- ✅ `@prisma/client` - Prisma ORM client
- ✅ `prisma` - Prisma CLI (devDependency)

### AI & LLM SDKs
- ✅ `@ai-sdk/openai` - OpenAI SDK for AI SDK
- ✅ `@ai-sdk/anthropic` - Anthropic SDK for AI SDK
- ✅ `@ai-sdk/google` - Google SDK for AI SDK
- ✅ `ai` - Vercel AI SDK

### UI Components (Radix UI)
- ✅ `@radix-ui/react-dialog` - Dialog component
- ✅ `@radix-ui/react-label` - Label component
- ✅ `@radix-ui/react-select` - Select component
- ✅ `@radix-ui/react-separator` - Separator component
- ✅ `@radix-ui/react-slider` - Slider component
- ✅ `@radix-ui/react-slot` - Slot component
- ✅ `@radix-ui/react-switch` - Switch component

### React & Next.js
- ✅ `react` - React library
- ✅ `react-dom` - React DOM
- ✅ `next` - Next.js framework
- ✅ `@types/react` - TypeScript types for React (devDependency)
- ✅ `@types/react-dom` - TypeScript types for React DOM (devDependency)

### UI Icons & Utilities
- ✅ `lucide-react` - Icon library

### Markdown Rendering
- ✅ `react-markdown` - React markdown renderer
- ✅ `remark-gfm` - GitHub Flavored Markdown plugin

### State Management & Data Fetching
- ✅ `@tanstack/react-query` - React Query for data fetching
- ✅ `@trpc/client` - tRPC client
- ✅ `@trpc/react-query` - tRPC React Query integration
- ✅ `@trpc/server` - tRPC server

### Validation & Serialization
- ✅ `zod` - Schema validation
- ✅ `superjson` - JSON serialization with types
- ✅ `ajv` - JSON schema validator
- ✅ `ajv-formats` - Format validators for ajv

### Styling & UI Utilities
- ✅ `tailwindcss` - Tailwind CSS (devDependency)
- ✅ `tailwind-merge` - Tailwind class merger
- ✅ `tailwindcss-animate` - Tailwind animation utilities
- ✅ `class-variance-authority` - Component variant management
- ✅ `clsx` - Conditional class names utility
- ✅ `autoprefixer` - CSS autoprefixer (devDependency)
- ✅ `postcss` - PostCSS processor (devDependency)

### File Processing
- ✅ `pdf-parse` - PDF text extraction
- ✅ `@types/pdf-parse` - TypeScript types for pdf-parse (devDependency)

### Development Tools
- ✅ `typescript` - TypeScript compiler (devDependency)
- ✅ `@types/node` - TypeScript types for Node.js (devDependency)
- ✅ `eslint` - ESLint linter (devDependency)
- ✅ `eslint-config-next` - Next.js ESLint config (devDependency)
- ✅ `@typescript-eslint/eslint-plugin` - TypeScript ESLint plugin (devDependency)
- ✅ `@typescript-eslint/parser` - TypeScript ESLint parser (devDependency)

## Summary

**Status: ✅ All packages are properly declared in package.json**

All external package imports found in the codebase are present in either `dependencies` or `devDependencies` in `package.json`. No missing packages detected.

---

*Generated: Package dependency audit*
*Last checked: All source files in app/, components/, lib/, and server/ directories*

