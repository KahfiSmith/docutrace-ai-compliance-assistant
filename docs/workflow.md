# Workflow

## Overview

This document describes the main flows in the AI Compliance Assistant system.

## 1. User Onboarding Workflow

```txt
User signs up
 ↓
User creates organization
 ↓
User enters dashboard
 ↓
User uploads first document
 ↓
System processes document
 ↓
User starts asking questions
```

## 2. Document Upload Workflow

```txt
User selects document
 ↓
Frontend sends multipart upload request
 ↓
API validates file type and size
 ↓
API stores file in object storage
 ↓
API creates document record with status UPLOADED
 ↓
API adds processing job to queue
 ↓
API returns document response
```

## Accepted File Types

MVP accepted file types:

```txt
PDF
DOCX
TXT
```

Optional later:

```txt
XLSX
CSV
Image-based PDF with OCR
```

## File Validation Rules

- File must not be empty.
- File must be under allowed size limit.
- File type must be allowed.
- User must belong to current organization.
- User must have permission to upload document.

## 3. Document Processing Workflow

```txt
Worker receives document-processing job
 ↓
Worker updates document status to PROCESSING
 ↓
Worker downloads file from storage
 ↓
Worker extracts text
 ↓
Worker normalizes text
 ↓
Worker chunks text
 ↓
Worker updates document status to INDEXING
 ↓
Worker generates embeddings
 ↓
Worker stores chunks and embeddings
 ↓
Worker updates document status to READY
```

### Implementation

The document processing worker is implemented in `apps/worker/src/processors/document-processing.processor.ts`.

Modules involved:

- `StorageService` — Downloads file from Cloudflare R2 (S3-compatible)
- `ParserService` — Extracts text from PDF, DOCX, TXT files
- `ChunkingService` — Splits text into overlapping chunks
- `EmbeddingsService` — Generates vector embeddings using OpenAI

### Chunking Strategy

- Chunk size: 1000 characters
- Overlap: 200 characters
- Minimum chunk length: 50 characters
- Preserves page numbers when available
- Token estimation: ~4 chars per token

### Embedding Model

- Model: `text-embedding-3-small`
- Dimensions: 1536
- Batch size: 100 texts per API call

## Failure Handling

If processing fails:

```txt
Worker catches error
 ↓
Worker stores errorMessage
 ↓
Worker updates document status to FAILED
```

User should be able to see failed status.

## 4. Text Extraction Workflow

```txt
File received by worker
 ↓
Detect file type
 ↓
Use parser based on file type
 ↓
Extract raw text
 ↓
Preserve page number if possible
 ↓
Return normalized text blocks
```

## Text Normalization Rules

- Remove excessive whitespace.
- Preserve headings if possible.
- Preserve page number if available.
- Do not remove important numbering.
- Do not translate text.
- Do not summarize during extraction.

## 5. Chunking Workflow

```txt
Extracted text
 ↓
Split by section or heading if possible
 ↓
Fallback to token-based chunking
 ↓
Add overlap between chunks
 ↓
Attach metadata
 ↓
Store chunks
```

## Chunk Metadata

Each chunk should store:

```txt
documentId
organizationId
pageNumber
chunkIndex
sectionTitle
tokenCount
```

## Chunking Rules

- Chunk should be large enough to preserve context.
- Chunk should not be too large for retrieval.
- Recommended chunk size for MVP: 500-1000 tokens.
- Recommended overlap: 100-200 tokens.
- Preserve page number for citation.

## 6. Embedding Workflow

```txt
Chunk content
 ↓
Send to embedding model
 ↓
Receive embedding vector
 ↓
Store vector in document_chunks
```

## Embedding Rules

- Do not embed empty content.
- Do not embed duplicated chunks if avoidable.
- Retry failed embedding requests.
- Track embedding cost if possible.

## 7. Chat With Document Workflow

```txt
User sends question
 ↓
API validates session and organization
 ↓
API stores user message
 ↓
API generates question embedding
 ↓
API searches relevant chunks
 ↓
API builds LLM context
 ↓
API calls LLM
 ↓
API stores assistant message
 ↓
API returns answer with citations
```

### Implementation

The chat module is implemented in `apps/api/src/modules/chat/`.

Modules involved:

- `ChatService` — Manages sessions, messages, and RAG flow
- `AiService` — Generates embeddings and LLM answers

### RAG Flow

1. User question is embedded using `text-embedding-3-small`
2. Vector similarity search in `document_chunks` table using pgvector cosine distance (`<=>` operator)
3. Top 5 most relevant chunks are retrieved
4. Chunks are formatted as context for the LLM
5. LLM generates answer based only on provided context
6. Citations are attached to the response

### Query Filtering

- Always filtered by `organizationId` (tenant isolation)
- Only documents with status `READY` are searched
- If `documentIds` provided, search is scoped to those documents

## Retrieval Rules

- Search must be scoped by organizationId.
- Only use documents with status READY.
- If documentIds are provided, search only within those documents.
- Retrieve top relevant chunks.
- Filter low relevance chunks if possible.

## Answer Rules

If relevant chunks are found:

- Answer based on retrieved chunks.
- Include citations.
- Mention uncertainty if context is incomplete.

If no relevant chunks are found:

```txt
The requested information was not found in the available documents.
```

## 8. Audit Checklist Workflow

```txt
User creates audit
 ↓
User selects framework or custom objective
 ↓
User selects documents
 ↓
API creates audit record
 ↓
API adds audit-generation job to queue
 ↓
Worker retrieves relevant document chunks
 ↓
Worker asks AI to generate checklist
 ↓
Worker stores audit items
 ↓
Audit status becomes COMPLETED
```

### Implementation

The audit generation is implemented in:

- `apps/api/src/modules/audits/` — API module (CRUD)
- `apps/worker/src/processors/audit-generation.processor.ts` — Worker processor

### Supported Frameworks

- `ISO_9001` — Quality Management
- `ISO_14001` — Environmental Management
- `ISO_45001` — Occupational Health & Safety
- Custom frameworks (any string)

### Generation Flow

1. Worker retrieves document chunks (filtered by organizationId)
2. Chunks are formatted as context for the LLM
3. LLM generates audit checklist items with:
   - Title and description
   - Compliance status (COMPLIANT, PARTIAL, MISSING, NEEDS_REVIEW)
   - Evidence from documents
   - Recommendations for non-compliant items
   - Citations to source documents
4. Items are stored in `audit_items` table
5. Audit status is updated to COMPLETED

## Audit Item Status

```txt
COMPLIANT
PARTIAL
MISSING
NEEDS_REVIEW
```

## Audit Rules

- Audit checklist must cite evidence if available.
- Missing evidence should be marked as MISSING or NEEDS_REVIEW.
- AI must not claim compliance without document evidence.

## 9. Report Generation Workflow

```txt
User selects audit
 ↓
User requests report
 ↓
API creates report record
 ↓
API adds report-generation job
 ↓
Worker reads audit items
 ↓
Worker generates report content
 ↓
Worker stores report
 ↓
Report status becomes COMPLETED
```

### Implementation

The report generation is implemented in:

- `apps/api/src/modules/reports/` — API module (CRUD)
- `apps/worker/src/processors/report-generation.processor.ts` — Worker processor

### Report Generation Flow

1. Worker retrieves audit with all items
2. Calculates compliance statistics:
   - Total items
   - Compliant count and percentage
   - Partial count
   - Missing count
   - Needs Review count
3. Formats audit items as context for the LLM
4. LLM generates professional report in markdown format
5. Report is stored in `reports` table
6. Report status is updated to COMPLETED

### Report Sections

MVP report should include:

```txt
Executive Summary
Compliance Overview (statistics)
Detailed Findings
Recommendations
Conclusion
```

## 10. Document Delete Workflow

```txt
User requests delete document
 ↓
API validates permission
 ↓
API deletes file from object storage
 ↓
API deletes document chunks
 ↓
API deletes document record
```

## 11. Status Lifecycle

Document status:

```txt
UPLOADED
 ↓
PROCESSING
 ↓
INDEXING
 ↓
READY
```

Failed state:

```txt
FAILED
```

Audit status:

```txt
DRAFT
 ↓
PROCESSING
 ↓
COMPLETED
```

Failed state:

```txt
FAILED
```

Report status:

```txt
DRAFT
 ↓
PROCESSING
 ↓
COMPLETED
```

Failed state:

```txt
FAILED
```
