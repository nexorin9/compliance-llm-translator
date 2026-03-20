import * as fs from 'fs';
import * as path from 'path';
import pdfParse from 'pdf-parse';

/**
 * Read a compliance document and extract plain text content.
 * Supports PDF, TXT, and Markdown formats.
 */
export async function readFile(filePath: string): Promise<string> {
  // Check file existence
  if (!fs.existsSync(filePath)) {
    throw new Error(`文件不存在: ${filePath}`);
  }

  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case '.pdf':
      return await parsePdf(filePath);
    case '.txt':
      return await parseTxt(filePath);
    case '.md':
      return await parseMarkdown(filePath);
    default:
      throw new Error(`不支持的文件格式: ${ext}，仅支持 PDF、TXT、Markdown`);
  }
}

/**
 * Extract text from a PDF file using pdf-parse.
 */
async function parsePdf(filePath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return cleanText(data.text);
}

/**
 * Read a plain text file.
 */
async function parseTxt(filePath: string): Promise<string> {
  const content = fs.readFileSync(filePath, 'utf-8');
  return cleanText(content);
}

/**
 * Read a Markdown file.
 */
async function parseMarkdown(filePath: string): Promise<string> {
  const content = fs.readFileSync(filePath, 'utf-8');
  return cleanText(content);
}

/**
 * Clean extracted text by removing extra whitespace, page headers/footers残留.
 */
function cleanText(text: string): string {
  return text
    // Replace multiple horizontal whitespace (spaces/tabs) with single space, preserve newlines
    .replace(/[ \t]+/g, ' ')
    // Remove common page headers/footers patterns (e.g., "第 X 页 / 共 Y 页")
    .replace(/第\s*\d+\s*页\s*[\/\/]\s*共\s*\d+\s*页/gi, '')
    // Remove excessive newlines (more than 2 consecutive)
    .replace(/\n{3,}/g, '\n\n')
    // Trim leading/trailing whitespace from each line
    .split('\n')
    .map(line => line.trim())
    .join('\n')
    // Final trim
    .trim();
}

// Export for testing
export { parsePdf, parseTxt, parseMarkdown, cleanText };
