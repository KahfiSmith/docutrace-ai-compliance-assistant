# Implementation Patterns

## Overview

This document contains implementation patterns to keep the code structure consistent.

## General Principles

1. Controller should be thin.
2. Business logic should live in service.
3. Database access should go through Prisma service or repository.
4. Long-running process should be handled by queue.
5. Every organization-scoped query must include `organizationId`.
6. DTO must be used for request validation.
7. Errors should use consistent exception format.

## NestJS Module Pattern

Recommended module structure:

```txt
modules/
└── documents/
    ├── documents.module.ts
    ├── documents.controller.ts
    ├── documents.service.ts
    ├── documents.repository.ts
    ├── dto/
    │   ├── create-document.dto.ts
    │   └── upload-document.dto.ts
    └── types/
        └── document.types.ts
```

## Controller Pattern

Controller responsibilities:

- Receive request
- Validate params/body through DTO
- Get current user and organization context
- Call service
- Return response

Controller should not contain:

- Business logic
- Complex database query
- AI prompt construction
- File processing
- Queue processing logic

Example:

```ts
@Post('upload')
async uploadDocument(
  @CurrentUser() user: CurrentUserPayload,
  @CurrentOrganization() organization: CurrentOrganizationPayload,
  @UploadedFile() file: Express.Multer.File,
  @Body() dto: UploadDocumentDto,
) {
  return this.documentsService.upload({
    userId: user.id,
    organizationId: organization.id,
    file,
    dto,
  });
}
```

## Service Pattern

Service responsibilities:

- Business logic
- Permission checks
- Calling repositories
- Creating queue jobs
- Calling AI services when needed

Example:

```ts
async upload(input: UploadDocumentInput) {
  const document = await this.documentsRepository.createUploadedDocument({
    organizationId: input.organizationId,
    uploadedById: input.userId,
    title: input.dto.title,
    file: input.file,
  });

  await this.documentQueue.add('process-document', {
    documentId: document.id,
    organizationId: input.organizationId,
  });

  return document;
}
```

## Repository Pattern

Repository responsibilities:

- Encapsulate Prisma queries
- Apply tenant filtering
- Keep database access consistent

Example:

```ts
findById(params: { id: string; organizationId: string }) {
  return this.prisma.document.findFirst({
    where: {
      id: params.id,
      organizationId: params.organizationId,
    },
  });
}
```

## DTO Pattern

All request body must use DTO.

Example:

```ts
export class CreateChatMessageDto {
  @IsString()
  @MinLength(1)
  message: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];
}
```

## Response Pattern

All API responses should follow:

```ts
{
  success: true,
  data: result,
  meta?: meta
}
```

Error response:

```ts
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: unknown
  }
}
```

## Queue Pattern

Use queues for:

- Document processing
- Embedding generation
- Audit generation
- Report generation

Do not use HTTP request lifecycle for long-running tasks.

Queue job payload should include:

```ts
{
  organizationId: string;
  documentId?: string;
  auditId?: string;
  reportId?: string;
}
```

## Worker Processor Pattern

Processor responsibilities:

- Receive job
- Load resource by organizationId
- Process resource
- Update status
- Handle failure

Example flow:

```txt
Receive job
 ↓
Set status PROCESSING
 ↓
Process
 ↓
Set status READY / COMPLETED
```

## Status Update Pattern

For long-running process:

1. Set status to processing.
2. Execute process.
3. Set status to completed.
4. On error, set status to failed and store error message.

## AI Service Pattern

AI-related logic should be isolated.

Recommended services:

```txt
AiService
EmbeddingService
RetrievalService
PromptBuilderService
CitationService
```

## RAG Pattern

RAG flow should be implemented as separate steps:

```txt
Validate input
 ↓
Generate query embedding
 ↓
Retrieve chunks
 ↓
Build prompt
 ↓
Call LLM
 ↓
Parse response
 ↓
Attach citations
```

Avoid putting all logic in one large service method.

## Tenant Scope Pattern

Every business query must include organizationId.

Correct:

```ts
where: {
  id,
  organizationId,
}
```

Incorrect:

```ts
where: {
  id,
}
```

## Error Handling Pattern

Use domain-specific error codes.

Examples:

```txt
DOCUMENT_NOT_FOUND
DOCUMENT_NOT_READY
ORGANIZATION_ACCESS_DENIED
AI_CONTEXT_NOT_FOUND
```

## File Storage Pattern

Do not expose storage key to frontend.

Use:

```txt
API endpoint
Signed URL
Short expiration
```

## Authentication Pattern

Use JWT with access + refresh tokens.

### Token Strategy

- Access token: short-lived (15 minutes)
- Refresh token: long-lived (7 days)
- Store hashed refresh token in User table

### Register Flow

```txt
Validate input (DTO)
  ↓
Check email not exists
  ↓
Hash password (bcrypt, 10 rounds)
  ↓
Create user + organization + membership (transaction)
  ↓
Generate access + refresh tokens
  ↓
Hash and store refresh token
  ↓
Return user + tokens
```

### Login Flow

```txt
Validate input (DTO)
  ↓
Find user by email
  ↓
Compare password with bcrypt
  ↓
Generate access + refresh tokens
  ↓
Hash and store refresh token
  ↓
Return user + tokens
```

### Refresh Flow

```txt
Validate refresh token (JWT verify)
  ↓
Find user by token payload
  ↓
Compare refresh token with stored hash
  ↓
Generate new access + refresh tokens
  ↓
Hash and store new refresh token
  ↓
Return new tokens
```

### Guard Pattern

Use `JwtAuthGuard` for protected routes:

```typescript
@UseGuards(JwtAuthGuard)
@Get('me')
async getMe(@CurrentUser() user: CurrentUserPayload) {
  return this.authService.getMe(user.id);
}
```

Use `OrganizationGuard` for organization-scoped routes:

```typescript
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Get('documents')
async getDocuments(@CurrentOrganization() org: CurrentOrganizationPayload) {
  return this.documentsService.findAll(org.id);
}
```

### Decorator Pattern

```typescript
@CurrentUser()    // Extracts user from JWT payload
@CurrentOrganization()  // Extracts organization from x-organization-id header
```

## Configuration Pattern

Use environment variables for:

```txt
DATABASE_URL
REDIS_URL
S3_ACCESS_KEY_ID
S3_SECRET_ACCESS_KEY
S3_BUCKET
S3_ENDPOINT
OPENAI_API_KEY
JWT_SECRET
```

Never hardcode secrets.

## Caching Pattern

Use Redis caching for frequently accessed data:

```typescript
import { CacheTTL } from '@nestjs/cache-manager';

@Get('me')
@UseGuards(JwtAuthGuard)
@CacheTTL(10000)  // Cache for 10 seconds
async getMe(@CurrentUser() user: CurrentUserPayload) {
  return this.authService.getMe(user.id);
}
```

Cache TTL guidelines:

- Health endpoint: 30 seconds
- User profile: 10 seconds
- Organization list: 10 seconds
- Document list: 5 seconds
- Write operations: No caching

## Rate Limiting Pattern

Use ThrottlerModule for rate limiting:

```typescript
// In app.module.ts
ThrottlerModule.forRoot([
  {
    name: 'short',
    ttl: 1000,    // 1 second
    limit: 3,     // 3 requests per second
  },
  {
    name: 'medium',
    ttl: 10000,   // 10 seconds
    limit: 20,    // 20 requests per 10 seconds
  },
  {
    name: 'long',
    ttl: 60000,   // 1 minute
    limit: 100,   // 100 requests per minute
  },
])
```

Skip rate limiting for specific endpoints:

```typescript
@Post('register')
@SkipThrottle()
async register(@Body() dto: RegisterDto) {
  return this.authService.register(dto);
}
```

## Error Handling Pattern

Use global exception filter for consistent error responses:

```typescript
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    // Handle HttpException and unknown errors
    // Return consistent error format
  }
}
```

Error response format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

## Testing Pattern

Minimum tests:

- Service unit tests
- Repository tests for tenant filtering
- API integration tests for critical endpoints
- Worker tests for document processing flow

## Naming Pattern

Files:

```txt
documents.service.ts
documents.controller.ts
documents.repository.ts
create-document.dto.ts
document.types.ts
```

Classes:

```txt
DocumentsService
DocumentsController
DocumentsRepository
CreateDocumentDto
```

Methods:

```txt
create
findById
findMany
updateStatus
delete
```
