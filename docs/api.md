# API Specification

## Overview

The API uses REST with NestJS.

All API responses should be consistent and predictable.

## Base URL

```txt
/api
```

## Authentication

All protected routes require authenticated user.

Authorization should check:

1. User is authenticated.
2. User belongs to organization.
3. User has permission to perform action.

## Request Headers

```txt
Authorization: Bearer <token>
Content-Type: application/json
```

For organization scoped endpoints:

```txt
x-organization-id: <organizationId>
```

## Standard Success Response

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

## Standard Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": {}
  }
}
```

## Common Error Codes

```txt
UNAUTHORIZED
FORBIDDEN
VALIDATION_ERROR
NOT_FOUND
ORGANIZATION_REQUIRED
DOCUMENT_NOT_READY
DOCUMENT_PROCESSING_FAILED
INTERNAL_SERVER_ERROR
```

## Endpoints

# Auth

## POST `/auth/register`

Register a new user and create an organization.

Request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "organizationName": "My Company"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## POST `/auth/login`

Login with email and password.

Request:

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## POST `/auth/refresh`

Get new access token using refresh token.

Request:

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Response:

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## GET `/auth/me`

Get current authenticated user. Requires `Authorization: Bearer <accessToken>` header.

Response:

```json
{
  "success": true,
  "data": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "avatarUrl": null,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "memberships": [
      {
        "role": "OWNER",
        "organization": {
          "id": "org_id",
          "name": "My Company",
          "slug": "my-company-abc123"
        }
      }
    ]
  }
}
```

## POST `/auth/logout`

Logout and invalidate refresh token. Requires `Authorization: Bearer <accessToken>` header.

Response:

```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

# Organizations

## GET `/organizations`

Get organizations where current user is a member.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "org_id",
      "name": "Company Name",
      "slug": "company-name",
      "role": "OWNER"
    }
  ]
}
```

## POST `/organizations`

Create organization.

Request:

```json
{
  "name": "Company Name"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "org_id",
    "name": "Company Name",
    "slug": "company-name"
  }
}
```

---

# Documents

## GET `/documents`

Get documents in current organization.

Query params:

```txt
status
search
page
limit
```

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "document_id",
      "title": "SOP Quality Control",
      "fileName": "sop-qc.pdf",
      "fileType": "application/pdf",
      "status": "READY",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

## POST `/documents/upload`

Upload document.

Content-Type:

```txt
multipart/form-data
```

Form fields:

```txt
file
title
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "document_id",
    "title": "SOP Quality Control",
    "status": "UPLOADED"
  }
}
```

Notes:

- API stores file.
- API creates document record.
- API adds processing job to queue.

## GET `/documents/:id`

Get document detail.

Response:

```json
{
  "success": true,
  "data": {
    "id": "document_id",
    "title": "SOP Quality Control",
    "fileName": "sop-qc.pdf",
    "fileType": "application/pdf",
    "fileSize": 123456,
    "status": "READY",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

## DELETE `/documents/:id`

Delete document.

Response:

```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

## GET `/documents/:id/download`

Get signed download URL for a document.

Response:

```json
{
  "success": true,
  "data": {
    "url": "https://signed-url..."
  }
}
```

Notes:

- Returns a signed URL with 1 hour expiration
- Use this URL to download the file directly from storage

---

# Chat

## GET `/chat/sessions`

Get chat sessions.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "session_id",
      "title": "Audit SOP Discussion",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## POST `/chat/sessions`

Create chat session.

Request:

```json
{
  "title": "New Chat"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "session_id",
    "title": "New Chat"
  }
}
```

## GET `/chat/sessions/:id/messages`

Get messages from chat session.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "message_id",
      "role": "USER",
      "content": "What is the procedure for handling defective products?",
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "message_id",
      "role": "ASSISTANT",
      "content": "Based on the QC SOP...",
      "citations": [
        {
          "documentId": "document_id",
          "documentTitle": "SOP Quality Control",
          "pageNumber": 4,
          "chunkId": "chunk_id"
        }
      ],
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## POST `/chat/sessions/:id/messages`

Send message to document chat.

Request:

```json
{
  "message": "What is the procedure for handling defective products?",
  "documentIds": ["document_id"]
}
```

Response:

```json
{
  "success": true,
  "data": {
    "answer": "Based on the Quality Control SOP...",
    "citations": [
      {
        "documentId": "document_id",
        "documentTitle": "SOP Quality Control",
        "pageNumber": 4,
        "chunkId": "chunk_id"
      }
    ]
  }
}
```

Rules:

- Only use documents with status `READY`.
- Search must be scoped by organization.
- Answer must include citation when context exists.

---

# Audits

## GET `/audits`

Get audit list.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "audit_id",
      "title": "Internal ISO 9001 Audit",
      "framework": "ISO_9001",
      "status": "COMPLETED",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## POST `/audits`

Create audit checklist.

Request:

```json
{
  "title": "Internal ISO 9001 Audit",
  "framework": "ISO_9001",
  "documentIds": ["document_id"]
}
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "audit_id",
    "title": "Internal ISO 9001 Audit",
    "status": "PROCESSING"
  }
}
```

## GET `/audits/:id`

Get audit detail.

Response:

```json
{
  "success": true,
  "data": {
    "id": "audit_id",
    "title": "Internal ISO 9001 Audit",
    "framework": "ISO_9001",
    "status": "COMPLETED",
    "items": [
      {
        "id": "audit_item_id",
        "title": "Documented quality policy exists",
        "status": "COMPLIANT",
        "evidence": "Found in SOP Quality Manual page 3",
        "recommendation": null,
        "citations": []
      }
    ]
  }
}
```

---

# Reports

## GET `/reports`

Get all reports for the organization.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "report_id",
      "title": "Internal Audit Report",
      "status": "COMPLETED",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "audit": {
        "id": "audit_id",
        "title": "Internal ISO 9001 Audit",
        "framework": "ISO_9001"
      }
    }
  ]
}
```

## POST `/reports`

Generate report from audit.

Request:

```json
{
  "auditId": "audit_id",
  "title": "Internal Audit Report"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "report_id",
    "title": "Internal Audit Report",
    "status": "PROCESSING"
  }
}
```

## GET `/reports/:id`

Get report detail.

Response:

```json
{
  "success": true,
  "data": {
    "id": "report_id",
    "title": "Internal Audit Report",
    "status": "COMPLETED",
    "content": "Generated report content...",
    "audit": {
      "id": "audit_id",
      "title": "Internal ISO 9001 Audit",
      "framework": "ISO_9001"
    }
  }
}
```

## API Rules

1. All protected endpoints require authentication.
2. All business endpoints require organization context.
3. All database queries must be scoped by organization.
4. Do not expose internal storage key directly.
5. Use signed URL when file preview/download is needed.
6. Validate all request body using DTO.
7. Return consistent error format.
