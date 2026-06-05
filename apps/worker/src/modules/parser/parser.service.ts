import { Injectable, Logger } from '@nestjs/common';
import * as mammoth from 'mammoth';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse') as (buffer: Buffer) => Promise<{ text: string; numpages: number }>;

export interface ParsedDocument {
  text: string;
  pages: Array<{
    pageNumber: number;
    text: string;
  }>;
}

@Injectable()
export class ParserService {
  private readonly logger = new Logger(ParserService.name);

  async parse(buffer: Buffer, fileType: string): Promise<ParsedDocument> {
    this.logger.log(`Parsing document with type: ${fileType}`);

    if (fileType === 'application/pdf') {
      return this.parsePdf(buffer);
    }

    if (
      fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileType === 'application/msword'
    ) {
      return this.parseDocx(buffer);
    }

    if (fileType === 'text/plain') {
      return this.parseText(buffer);
    }

    throw new Error(`Unsupported file type: ${fileType}`);
  }

  private async parsePdf(buffer: Buffer): Promise<ParsedDocument> {
    const data = await pdfParse(buffer);
    const pages = data.text.split(/\f/).map((text: string, index: number) => ({
      pageNumber: index + 1,
      text: text.trim(),
    }));

    return {
      text: data.text,
      pages: pages.filter((p: { text: string }) => p.text.length > 0),
    };
  }

  private async parseDocx(buffer: Buffer): Promise<ParsedDocument> {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value;

    return {
      text,
      pages: [{ pageNumber: 1, text }],
    };
  }

  private parseText(buffer: Buffer): ParsedDocument {
    const text = buffer.toString('utf-8');

    return {
      text,
      pages: [{ pageNumber: 1, text }],
    };
  }
}
