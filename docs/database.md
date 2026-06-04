# Database Design

## Overview

The database uses PostgreSQL as the primary database and pgvector to store document embeddings.

The ORM used is Prisma.

## Design Principles

1. All business data must have an `organizationId`.
2. Queries must always be scoped by organization.
3. Documents can only be used for chat when the status is `READY`.
4. Original files are stored in object storage, not in the database.
5. Embeddings are stored in the `document_chunks` table.

## Main Entities

```txt
User
Organization
OrganizationMember
Document
DocumentChunk
ChatSession
ChatMessage
Audit
AuditItem
Report
```

## Enums

### DocumentStatus

```txt
UPLOADED
PROCESSING
INDEXING
READY
FAILED
```

### OrganizationRole

```txt
OWNER
ADMIN
MEMBER
```

### ChatRole

```txt
USER
ASSISTANT
SYSTEM
```

### AuditStatus

```txt
DRAFT
PROCESSING
COMPLETED
FAILED
```

### ReportStatus

```txt
DRAFT
PROCESSING
COMPLETED
FAILED
```

## Tables

## users

Stores application users.

Fields:

```txt
id
name
email
avatarUrl
createdAt
updatedAt
```

Notes:

- User can belong to multiple organizations.
- Authentication provider can be external.

## organizations

Stores tenant/workspace.

Fields:

```txt
id
name
slug
createdAt
updatedAt
```

Notes:

- All business data belongs to organization.
- `slug` should be unique.

## organization_members

Connects users to organizations.

Fields:

```txt
id
organizationId
userId
role
createdAt
updatedAt
```

Relations:

```txt
organization_members.organizationId -> organizations.id
organization_members.userId -> users.id
```

Unique constraints:

```txt
organizationId + userId
```

## documents

Stores uploaded document metadata.

Fields:

```txt
id
organizationId
uploadedById
title
fileName
fileType
fileSize
storageKey
status
errorMessage
createdAt
updatedAt
```

Important fields:

- `storageKey` points to object storage.
- `status` determines whether document can be used.
- `errorMessage` stores processing error if failed.

Relations:

```txt
documents.organizationId -> organizations.id
documents.uploadedById -> users.id
```

Indexes:

```txt
organizationId
status
createdAt
```

## document_chunks

Stores extracted and embedded document chunks.

Fields:

```txt
id
organizationId
documentId
content
pageNumber
chunkIndex
tokenCount
embedding
metadata
createdAt
updatedAt
```

Important fields:

- `embedding` uses pgvector.
- `content` contains the text used for retrieval.
- `metadata` can store section title, heading, page info, etc.

Relations:

```txt
document_chunks.organizationId -> organizations.id
document_chunks.documentId -> documents.id
```

Indexes:

```txt
organizationId
documentId
embedding vector index
```

Notes:

- Vector search must be filtered by `organizationId`.
- Optionally filter by document IDs if user chats with selected documents.

## chat_sessions

Stores chat sessions.

Fields:

```txt
id
organizationId
userId
title
createdAt
updatedAt
```

Relations:

```txt
chat_sessions.organizationId -> organizations.id
chat_sessions.userId -> users.id
```

Indexes:

```txt
organizationId
userId
createdAt
```

## chat_messages

Stores chat messages.

Fields:

```txt
id
organizationId
chatSessionId
role
content
citations
metadata
createdAt
updatedAt
```

Relations:

```txt
chat_messages.organizationId -> organizations.id
chat_messages.chatSessionId -> chat_sessions.id
```

Notes:

- `citations` should include document id, chunk id, page number, and source title.
- Assistant messages should include citations when based on documents.

## audits

Stores audit generation requests.

Fields:

```txt
id
organizationId
createdById
title
description
framework
status
createdAt
updatedAt
```

Examples of framework:

```txt
ISO_9001
ISO_14001
ISO_45001
CUSTOM
```

Relations:

```txt
audits.organizationId -> organizations.id
audits.createdById -> users.id
```

## audit_items

Stores generated checklist items.

Fields:

```txt
id
organizationId
auditId
title
description
status
evidence
recommendation
citations
createdAt
updatedAt
```

Possible item status:

```txt
COMPLIANT
PARTIAL
MISSING
NEEDS_REVIEW
```

Relations:

```txt
audit_items.organizationId -> organizations.id
audit_items.auditId -> audits.id
```

## reports

Stores generated reports.

Fields:

```txt
id
organizationId
createdById
auditId
title
content
status
createdAt
updatedAt
```

Relations:

```txt
reports.organizationId -> organizations.id
reports.createdById -> users.id
reports.auditId -> audits.id
```

## Tenant Isolation Rules

Every query to business data must include:

```txt
organizationId
```

Examples:

Correct:

```ts
prisma.document.findMany({
  where: {
    organizationId,
  },
});
```

Incorrect:

```ts
prisma.document.findMany();
```

## Vector Search Rules

Vector search must always filter by organization.

Example logic:

```txt
Find document chunks
WHERE organizationId = currentOrganizationId
ORDER BY embedding <-> questionEmbedding
LIMIT topK
```

## Data Deletion Rules

When deleting a document:

1. Delete object from storage.
2. Delete document chunks.
3. Delete document record.
4. Keep audit logs if audit logs exist.

## MVP Database Priority

Implement in this order:

1. users
2. organizations
3. organization_members
4. documents
5. document_chunks
6. chat_sessions
7. chat_messages
8. audits
9. audit_items
10. reports
