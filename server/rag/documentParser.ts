import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

export interface ParsedPage {
  pageNumber: number;
  text: string;
}

export interface DocumentChunkOutput {
  pageNumber: number;
  chunkIndex: number;
  text: string;
}

function cleanText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractDocumentPages(
  buffer: Buffer,
  fileType: 'PDF' | 'DOCX' | 'TXT'
): Promise<ParsedPage[]> {
  if (fileType === 'TXT') {
    const text = cleanText(buffer.toString('utf8'));
    if (!text) throw new Error('The uploaded TXT file contains no readable text.');
    return [{ pageNumber: 1, text }];
  }

  if (fileType === 'DOCX') {
    const result = await mammoth.extractRawText({ buffer });
    const text = cleanText(result.value || '');
    if (!text) throw new Error('The uploaded DOCX file contains no extractable text.');
    return [{ pageNumber: 1, text }];
  }

  if (fileType === 'PDF') {
    const parser = new PDFParse({ data: buffer });
    try {
      const parsed = await parser.getText();
      if (parsed.pages && parsed.pages.length > 0) {
        const pages = parsed.pages
          .map((p, idx) => ({
            pageNumber: p.num || idx + 1,
            text: cleanText(p.text || ''),
          }))
          .filter((p) => p.text.length > 0);
        if (pages.length > 0) return pages;
      }
      const fallbackText = cleanText(parsed.text || '');
      if (!fallbackText) {
        throw new Error('The uploaded PDF contains no extractable text (it may be scanned images).');
      }
      return [{ pageNumber: 1, text: fallbackText }];
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  throw new Error(`Unsupported file type: ${String(fileType)}`);
}

export function chunkPages(
  pages: ParsedPage[],
  chunkSize = 1100,
  overlap = 180
): DocumentChunkOutput[] {
  const chunks: DocumentChunkOutput[] = [];
  let globalIndex = 0;

  for (const page of pages) {
    const text = page.text;
    if (text.length <= chunkSize) {
      chunks.push({ pageNumber: page.pageNumber, chunkIndex: globalIndex++, text });
      continue;
    }

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + chunkSize, text.length);
      if (end < text.length) {
        const lastPeriod = text.lastIndexOf('. ', end);
        const lastNewline = text.lastIndexOf('\n', end);
        const breakAt = Math.max(lastPeriod, lastNewline);
        if (breakAt > start + chunkSize * 0.5) {
          end = breakAt + 1;
        }
      }
      const slice = text.slice(start, end).trim();
      if (slice.length > 0) {
        chunks.push({
          pageNumber: page.pageNumber,
          chunkIndex: globalIndex++,
          text: slice,
        });
      }
      if (end >= text.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  }

  return chunks;
}
