/**
 * Text parser for compliance documents.
 * Splits documents into sections and extracts actionable requirements.
 */

/**
 * Represents a structured compliance requirement.
 */
export interface RequirementItem {
  /** Section heading this requirement belongs to */
  section: string;
  /** The actionable requirement text */
  requirement: string;
  /** Original text from the document */
  originalText: string;
}

/**
 * Split a compliance document into sections based on heading patterns.
 * Handles common heading formats like "一、", "1.", "1.1", "【xxx】", etc.
 */
export function splitIntoSections(text: string): Array<{ heading: string; content: string }> {
  const lines = text.split('\n');
  const sections: Array<{ heading: string; content: string }> = [];

  // Pure heading patterns - must match the ENTIRE line (no trailing content)
  const pureHeadingPatterns: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
    // Markdown headings: ## 标题 或 # 标题 (strip the # markers)
    [/^#{1,6}\s+[^#\n]+?\s*$/, (m) => m[0].replace(/^#+\s+/, '').trim()],
    [/^第[一二三四五六七八九十百0-9]+[章节条款][：:：]?\s*$/, (m) => m[0].trim()],
    [/^【[^】]+】\s*$/, (m) => m[0].trim()],
    [/^\[[^\]]+\]\s*$/, (m) => m[0].trim()],
    [/^[0-9]+(?:\.[0-9]+)*[.．:：]\s*$/, (m) => m[0].trim()],
    [/^附录[ABCDEFGHIJKLMNOPQRSTUVWXYZ0-9]\s*$/i, (m) => m[0].trim()],
  ];

  // Pure numbered heading: "一、" or "二、" alone on a line (no trailing content)
  const pureNumberedHeading = /^([一二三四五六七八九十百0-9]+)[、.．:：]\s*$/;

  // For numbered items with content: try to extract just the heading prefix
  const numberedPrefix = /^([一二三四五六七八九十百0-9]+)[、.．:：]\s*/;

  let currentHeading = '文档开头';
  let currentContent: string[] = [];
  let pendingHeading: string | null = null;

  function isPureHeading(trimmed: string): string | null {
    for (const [pattern, extractor] of pureHeadingPatterns) {
      if (pattern.test(trimmed)) {
        const m = trimmed.match(pattern);
        return m ? extractor(m) : null;
      }
    }
    // Check numbered pure heading
    const numMatch = trimmed.match(pureNumberedHeading);
    if (numMatch) {
      return numMatch[0].trim();
    }
    return null;
  }

  function getNumberedPrefix(trimmed: string): string | null {
    const m = trimmed.match(numberedPrefix);
    if (m) {
      const prefix = m[0].trim();
      // Only treat as heading prefix if there's NOTHING meaningful after
      // (i.e., the line is JUST the heading marker)
      const afterPrefix = trimmed.slice(m[0].length);
      if (afterPrefix.trim().length === 0) {
        return prefix;
      }
    }
    return null;
  }

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      if (currentContent.length > 0) currentContent.push(line);
      continue;
    }

    // Check if this is a pure heading (line is ONLY the heading)
    const pureHeading = isPureHeading(trimmed);
    if (pureHeading !== null) {
      // Save previous section
      if (pendingHeading !== null) {
        // Previous heading had no content yet - save with empty content
        sections.push({
          heading: pendingHeading,
          content: currentContent.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
        });
        currentContent = [];
      } else if (currentContent.length > 0) {
        // Transitioning from content to a new heading - save using currentHeading
        sections.push({
          heading: currentHeading,
          content: currentContent.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
        });
        currentContent = [];
      }
      pendingHeading = pureHeading;
      continue;
    }

    // Check if line starts with a numbered heading prefix but has content
    // e.g., "一、病历书写应当客观..." - the "一、" is a prefix but line has content
    const numPrefix = getNumberedPrefix(trimmed);
    if (numPrefix !== null) {
      // The prefix is NOT a heading - it's a numbered item marker
      // Treat the whole line as content
      if (pendingHeading !== null) {
        currentHeading = pendingHeading;
        pendingHeading = null;
      }
      currentContent.push(line);
      continue;
    }

    // Regular content line (including lines starting with "一、" that have actual content)
    if (pendingHeading !== null) {
      currentHeading = pendingHeading;
      pendingHeading = null;
    }
    currentContent.push(line);
  }

  // Don't forget the last section
  if (currentContent.length > 0) {
    sections.push({
      heading: pendingHeading ?? currentHeading,
      content: currentContent.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    });
  } else if (pendingHeading !== null) {
    // Document ends with a heading that had no content
    sections.push({
      heading: pendingHeading,
      content: '',
    });
  }

  return sections;
}

/**
 * Extract actionable requirements from a section's content.
 * Requirements are identified by keywords like "应", "必须", "应当", "不得", "严禁", "需要", "要求".
 */
export function extractRequirements(
  sections: Array<{ heading: string; content: string }>
): RequirementItem[] {
  const requirements: RequirementItem[] = [];

  // Keywords that indicate an actionable requirement (longer/more specific first)
  const requirementKeywords = [
    '应当', '必须', '必需要', '务必',
    '不得', '不准', '严禁',
    '需要', '需求', '要求',
    '应该', '应',
    '禁止', '不许', '须',
  ];

  // Deduplicate while preserving order (longer forms first)
  const uniqueKeywords: string[] = [];
  for (const kw of requirementKeywords) {
    if (!uniqueKeywords.includes(kw)) {
      uniqueKeywords.push(kw);
    }
  }

  // Build a regex that matches any of the requirement keywords
  const keywordPattern = new RegExp(`(${uniqueKeywords.join('|')})`, 'g');

  for (const section of sections) {
    // Split content into paragraphs (double newlines or single newlines for list items)
    const paragraphs = section.content
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0);

    for (const paragraph of paragraphs) {
      // Check if paragraph contains a requirement keyword
      if (keywordPattern.test(paragraph)) {
        // Reset lastIndex since we used test() which moves it
        keywordPattern.lastIndex = 0;

        // Extract sentences that contain requirement keywords
        const sentences = splitIntoSentences(paragraph);

        for (const sentence of sentences) {
          const trimmed = sentence.trim();
          if (trimmed.length < 10) continue; // Skip too-short fragments

          // Re-check if the sentence has a requirement keyword
          keywordPattern.lastIndex = 0;
          if (keywordPattern.test(trimmed)) {
            requirements.push({
              section: section.heading,
              requirement: trimmed,
              originalText: trimmed,
            });
          }
        }
      }
    }
  }

  return requirements;
}

/**
 * Split text into sentences, handling Chinese punctuation.
 */
function splitIntoSentences(text: string): string[] {
  // Split on Chinese sentence endings and English periods
  const sentences = text
    .split(/(?<=[。！？；\.])\s*/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  return sentences;
}

/**
 * Clean text by removing artifacts while preserving line structure.
 * Used after line-based parsing to clean up content within sections.
 */
export function cleanText(text: string): string {
  return text
    // Remove page number patterns like "第 X 页 / 共 Y 页"
    .replace(/第\s*\d+\s*页\s*[\/\/]\s*共\s*\d+\s*页/gi, '')
    // Remove specific page break indicators
    .replace(/---+/g, '')
    // Collapse multiple spaces within a line (but preserve newlines)
    .split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    // Remove excessive newlines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Main function: parse a compliance document and return structured requirements.
 */
export function parseDocument(text: string): RequirementItem[] {
  // Clean the input text first
  const cleaned = cleanText(text);

  // Split into sections
  const sections = splitIntoSections(cleaned);

  // Extract requirements
  const requirements = extractRequirements(sections);

  return requirements;
}
