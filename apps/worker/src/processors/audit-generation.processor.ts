import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '@repo/database';
import { QUEUE_NAMES, AuditStatus, AuditItemStatus } from '@repo/shared';
import OpenAI from 'openai';

interface AuditGenerationJobData {
  auditId: string;
  organizationId: string;
  documentIds?: string[];
}

@Processor(QUEUE_NAMES.AUDIT_GENERATION)
export class AuditGenerationProcessor extends WorkerHost {
  private readonly logger = new Logger(AuditGenerationProcessor.name);
  private readonly client: OpenAI;

  constructor(private readonly prisma: PrismaService) {
    super();
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async process(job: Job<AuditGenerationJobData>) {
    const { auditId, organizationId, documentIds } = job.data;
    this.logger.log(`Generating audit: ${auditId}`);

    try {
      const audit = await this.prisma.audit.findUnique({
        where: { id: auditId },
      });

      if (!audit) {
        throw new Error(`Audit not found: ${auditId}`);
      }

      this.logger.log('Retrieving document chunks');
      let chunks: Array<{
        content: string;
        title: string;
        pageNumber: number | null;
        documentId: string;
      }>;

      if (documentIds && documentIds.length > 0) {
        chunks = await this.prisma.$queryRaw`
          SELECT 
            dc.content,
            d.title,
            dc."pageNumber",
            dc."documentId"
          FROM document_chunks dc
          JOIN documents d ON d.id = dc."documentId"
          WHERE dc."organizationId" = ${organizationId}
            AND dc."documentId" = ANY(${documentIds}::text[])
            AND d.status = 'READY'
          ORDER BY dc."chunkIndex"
        `;
      } else {
        chunks = await this.prisma.$queryRaw`
          SELECT 
            dc.content,
            d.title,
            dc."pageNumber",
            dc."documentId"
          FROM document_chunks dc
          JOIN documents d ON d.id = dc."documentId"
          WHERE dc."organizationId" = ${organizationId}
            AND d.status = 'READY'
          ORDER BY dc."chunkIndex"
        `;
      }

      this.logger.log(`Found ${chunks.length} chunks`);

      const contextText = chunks
        .map(
          (c, i) =>
            `[${i + 1}] Document: ${c.title}${c.pageNumber ? `, Page ${c.pageNumber}` : ''}\n${c.content}`,
        )
        .join('\n\n---\n\n');

      const systemPrompt = `You are an AI compliance auditor. Generate a compliance audit checklist based on the provided documents and framework.

For each checklist item:
1. Assess compliance status: COMPLIANT, PARTIAL, MISSING, or NEEDS_REVIEW
2. Provide evidence from the documents (with citations)
3. Provide recommendations if non-compliant

Return a JSON array of audit items with this structure:
[
  {
    "title": "Requirement title",
    "description": "What the requirement means",
    "status": "COMPLIANT|PARTIAL|MISSING|NEEDS_REVIEW",
    "evidence": "Evidence found in documents (or null if missing)",
    "recommendation": "What to do to become compliant (or null if compliant)",
    "citations": [{"documentTitle": "...", "pageNumber": 1}]
  }
]

Framework: ${audit.framework}
${audit.description ? `Additional context: ${audit.description}` : ''}`;

      const userPrompt = `Document context:

${contextText}

Generate a comprehensive audit checklist for the ${audit.framework} framework based on these documents.`;

      this.logger.log('Calling LLM to generate audit items');
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content || '{"items":[]}';
      let items: Array<{
        title: string;
        description: string;
        status: string;
        evidence: string | null;
        recommendation: string | null;
        citations: Array<{ documentTitle: string; pageNumber?: number }>;
      }>;

      try {
        const parsed = JSON.parse(content);
        items = Array.isArray(parsed) ? parsed : parsed.items || [];
      } catch {
        this.logger.error('Failed to parse LLM response');
        items = [];
      }

      this.logger.log(`Generated ${items.length} audit items`);

      if (items.length > 0) {
        await this.prisma.auditItem.createMany({
          data: items.map((item) => ({
            organizationId,
            auditId,
            title: item.title,
            description: item.description,
            status: this.mapStatus(item.status),
            evidence: item.evidence,
            recommendation: item.recommendation,
            citations: item.citations || [],
          })),
        });
      }

      await this.prisma.audit.update({
        where: { id: auditId },
        data: { status: AuditStatus.COMPLETED },
      });

      this.logger.log(`Audit generation complete: ${auditId}`);
      return { success: true, auditId, itemsCount: items.length };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Audit generation failed: ${errorMessage}`);

      await this.prisma.audit.update({
        where: { id: auditId },
        data: { status: AuditStatus.FAILED },
      });

      throw error;
    }
  }

  private mapStatus(status: string): AuditItemStatus {
    const statusMap: Record<string, AuditItemStatus> = {
      COMPLIANT: AuditItemStatus.COMPLIANT,
      PARTIAL: AuditItemStatus.PARTIAL,
      MISSING: AuditItemStatus.MISSING,
      NEEDS_REVIEW: AuditItemStatus.NEEDS_REVIEW,
    };
    return statusMap[status] || AuditItemStatus.NEEDS_REVIEW;
  }
}
