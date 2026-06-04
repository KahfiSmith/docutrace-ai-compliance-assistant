import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: OpenAI;
  private readonly embeddingModel = 'text-embedding-3-small';
  private readonly chatModel = 'gpt-4o-mini';

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: text,
    });

    return response.data[0].embedding;
  }

  async generateAnswer(params: {
    question: string;
    context: Array<{
      content: string;
      documentTitle: string;
      pageNumber?: number;
      chunkId: string;
      documentId: string;
    }>;
  }): Promise<{
    answer: string;
    citations: Array<{
      documentId: string;
      documentTitle: string;
      pageNumber?: number;
      chunkId: string;
    }>;
  }> {
    const contextText = params.context
      .map(
        (c, i) =>
          `[${i + 1}] Document: ${c.documentTitle}${c.pageNumber ? `, Page ${c.pageNumber}` : ''}\n${c.content}`,
      )
      .join('\n\n---\n\n');

    const systemPrompt = `You are an AI Compliance Assistant for a B2B SaaS product.
Answer user questions based only on the provided document context.
If the answer is not found, say: "The requested information was not found in the available documents."
Always include citations when answering from documents.
Do not fabricate information.

When citing, use the format [1], [2], etc. matching the context numbers provided.`;

    const userPrompt = `Context from documents:

${contextText}

---

Question: ${params.question}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
    });

    const answer = response.choices[0]?.message?.content || 'No answer generated.';

    const citations = params.context.map((c) => ({
      documentId: c.documentId,
      documentTitle: c.documentTitle,
      pageNumber: c.pageNumber,
      chunkId: c.chunkId,
    }));

    return { answer, citations };
  }
}
