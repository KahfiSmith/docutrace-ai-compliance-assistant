# Coding Standards

## Overview

This document defines the coding standards for the AI Compliance Assistant.

## Language

Use TypeScript for all apps and packages.

## TypeScript Rules

Recommended:

```txt
strict: true
noImplicitAny: true
strictNullChecks: true
```

Rules:

- Avoid `any`.
- Prefer explicit types for public methods.
- Use union types for known states.
- Use enums or const objects for shared constants.
- Validate external input.

## Formatting

Use:

```txt
Prettier
ESLint
```

General formatting:

- 2 spaces indentation
- semicolon enabled
- single quote preferred
- trailing comma where valid

## Naming Convention

### Files

Use kebab-case:

```txt
documents.service.ts
create-document.dto.ts
chat-message.types.ts
```

### Classes

Use PascalCase:

```txt
DocumentsService
CreateDocumentDto
DocumentProcessor
```

### Variables and Functions

Use camelCase:

```txt
documentId
organizationId
createDocument
processDocument
```

### Constants

Use UPPER_SNAKE_CASE:

```txt
MAX_FILE_SIZE
DEFAULT_CHUNK_SIZE
DOCUMENT_STATUS
```

## NestJS Standards

## Controller

Controller must:

- Handle HTTP layer only.
- Use DTO for validation.
- Call service.
- Return response.

Controller must not:

- Access Prisma directly.
- Build AI prompts.
- Process files.
- Run long tasks.
- Contain complex business logic.

## Service

Service should:

- Contain business logic.
- Coordinate repository, queue, and external services.
- Validate ownership and permissions.
- Throw meaningful errors.

## Repository

Repository should:

- Encapsulate database access.
- Apply tenant filtering.
- Avoid business logic.

## DTO Validation

Use class-validator or Zod.

All request body must be validated.

Example:

```ts
export class CreateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;
}
```

## Error Handling

Use consistent error shape.

Example:

```json
{
  "success": false,
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "Document not found"
  }
}
```

Do not expose internal stack trace to client.

## Security Rules

- Never log secrets.
- Never expose API keys.
- Never expose raw storage keys.
- Always check organization access.
- Always validate file type and file size.
- Always scope database queries by organizationId.

## Database Rules

- Use Prisma migrations.
- Do not edit production database manually.
- Use indexes for frequently filtered fields.
- All business data must include organizationId.
- Vector search must filter by organizationId.

## API Rules

- Use REST for MVP.
- Use predictable route naming.
- Use plural resources.

Examples:

```txt
GET /documents
POST /documents/upload
GET /documents/:id
DELETE /documents/:id
```

## Queue Rules

Use queue for:

- Document processing
- Embedding generation
- Audit generation
- Report generation

Do not process large files inside API request.

## AI Rules in Code

AI-related code must:

- Be isolated in AI services.
- Use prompt templates.
- Include anti-hallucination instruction.
- Include citation requirement.
- Handle empty retrieval results.

## Logging

Log important lifecycle events:

```txt
Document uploaded
Document processing started
Document processing completed
Document processing failed
Chat request created
Audit generation started
Audit generation completed
```

Do not log:

```txt
API keys
Raw sensitive document content
Full embeddings
User passwords
```

## Testing Standards

Minimum testing scope:

- Document upload service
- Organization authorization
- Document processing worker
- Chat retrieval service
- API error response
- Tenant isolation

## Commit Message Style

Recommended:

```txt
feat: add document upload endpoint
fix: handle failed document processing
refactor: extract retrieval service
docs: update workflow docs
test: add document service tests
```

## Definition of Done

A feature is done when:

- Code is implemented.
- DTO validation exists.
- Error handling exists.
- Tenant scope is applied.
- Basic test is added where needed.
- Documentation is updated if behavior changes.
- No critical lint/type errors.
