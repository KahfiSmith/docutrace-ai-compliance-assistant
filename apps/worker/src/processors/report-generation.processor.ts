import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '@repo/database';
import { QUEUE_NAMES, ReportStatus } from '@repo/shared';
import OpenAI from 'openai';

interface ReportGenerationJobData {
  reportId: string;
  organizationId: string;
  auditId: string;
}

@Processor(QUEUE_NAMES.REPORT_GENERATION)
export class ReportGenerationProcessor extends WorkerHost {
  private readonly logger = new Logger(ReportGenerationProcessor.name);
  private readonly client: OpenAI;

  constructor(private readonly prisma: PrismaService) {
    super();
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async process(job: Job<ReportGenerationJobData>) {
    const { reportId, organizationId, auditId } = job.data;
    this.logger.log(`Generating report: ${reportId}`);

    try {
      const report = await this.prisma.report.findUnique({
        where: { id: reportId },
      });

      if (!report) {
        throw new Error(`Report not found: ${reportId}`);
      }

      const audit = await this.prisma.audit.findUnique({
        where: { id: auditId },
        include: {
          items: {
            select: {
              title: true,
              description: true,
              status: true,
              evidence: true,
              recommendation: true,
              citations: true,
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!audit) {
        throw new Error(`Audit not found: ${auditId}`);
      }

      this.logger.log(`Found audit with ${audit.items.length} items`);

      const compliant = audit.items.filter((i) => i.status === 'COMPLIANT').length;
      const partial = audit.items.filter((i) => i.status === 'PARTIAL').length;
      const missing = audit.items.filter((i) => i.status === 'MISSING').length;
      const needsReview = audit.items.filter((i) => i.status === 'NEEDS_REVIEW').length;
      const total = audit.items.length;
      const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 0;

      const itemsContext = audit.items
        .map(
          (item, i) =>
            `[${i + 1}] ${item.title}
Status: ${item.status}
Description: ${item.description || 'N/A'}
Evidence: ${item.evidence || 'No evidence found'}
Recommendation: ${item.recommendation || 'N/A'}`,
        )
        .join('\n\n---\n\n');

      const systemPrompt = `You are an AI compliance report writer. Generate a professional compliance report based on the audit results.

The report should include:
1. Executive Summary
2. Compliance Overview (statistics)
3. Detailed Findings
4. Recommendations
5. Conclusion

Write in a professional, formal tone. Use markdown formatting.

Return a JSON object with this structure:
{
  "content": "The full report content in markdown format"
}`;

      const userPrompt = `Audit: ${audit.title}
Framework: ${audit.framework}
${audit.description ? `Description: ${audit.description}` : ''}

Statistics:
- Total items: ${total}
- Compliant: ${compliant} (${complianceRate}%)
- Partial: ${partial}
- Missing: ${missing}
- Needs Review: ${needsReview}

Audit Items:
${itemsContext}

Generate a comprehensive compliance report.`;

      this.logger.log('Calling LLM to generate report');
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content || '{"content":"No report generated."}';
      let reportContent: string;

      try {
        const parsed = JSON.parse(content);
        reportContent = parsed.content || content;
      } catch {
        reportContent = content;
      }

      await this.prisma.report.update({
        where: { id: reportId },
        data: {
          content: reportContent,
          status: ReportStatus.COMPLETED,
        },
      });

      this.logger.log(`Report generation complete: ${reportId}`);
      return { success: true, reportId };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Report generation failed: ${errorMessage}`);

      await this.prisma.report.update({
        where: { id: reportId },
        data: { status: ReportStatus.FAILED },
      });

      throw error;
    }
  }
}
