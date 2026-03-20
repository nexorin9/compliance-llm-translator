/**
 * Formatter for translated compliance requirements.
 * Supports Markdown, HTML, and colored console output.
 */

import type { TranslatedRequirement } from './translator.js';

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',    // sections
  yellow: '\x1b[33m',   // plainLanguage
  red: '\x1b[31m',     // consequence
  cyan: '\x1b[36m',    // original
  dim: '\x1b[2m',
};

/**
 * Format translated requirements as Markdown.
 */
export function formatMarkdown(items: TranslatedRequirement[]): string {
  if (items.length === 0) {
    return '# 合规翻译结果\n\n（无翻译结果）\n';
  }

  const sections = groupBySection(items);
  const lines: string[] = ['# 合规翻译结果\n'];

  for (const [section, sectionItems] of Object.entries(sections)) {
    lines.push(`\n## ${section}\n`);
    lines.push('| 原始条款 | 通俗语言 | 违规后果 |');
    lines.push('|---------|---------|---------|');

    for (const item of sectionItems) {
      const original = escapeMarkdown(item.original);
      const plain = escapeMarkdown(item.plainLanguage);
      const consequence = escapeMarkdown(item.consequence);
      lines.push(`| ${original} | ${plain} | ${consequence} |`);
    }
  }

  return lines.join('\n');
}

/**
 * Format translated requirements as HTML page.
 */
export function formatHtml(items: TranslatedRequirement[]): string {
  if (items.length === 0) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>合规翻译结果</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; background: #f5f5f5; color: #333; padding: 2rem; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { text-align: center; color: #1a5276; margin-bottom: 2rem; font-size: 2rem; }
    .section { background: #fff; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .section-title { color: #1a5276; font-size: 1.3rem; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #3498db; }
    .item { padding: 1rem; border-left: 4px solid #3498db; margin-bottom: 1rem; background: #f8f9fa; border-radius: 4px; }
    .item:last-child { margin-bottom: 0; }
    .label { font-weight: bold; color: #555; font-size: 0.85rem; margin-bottom: 0.3rem; }
    .original { color: #666; font-style: italic; }
    .plain-language { color: #27ae60; font-size: 1rem; }
    .consequence { color: #c0392b; font-size: 0.95rem; margin-top: 0.5rem; }
    .footer { text-align: center; color: #888; font-size: 0.85rem; margin-top: 2rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🏥 合规翻译结果</h1>
    <p style="text-align:center;color:#888;margin-bottom:2rem;">医院等级评审标准 · 应知应会通俗版</p>
    <p style="text-align:center;color:#888;margin-bottom:2rem;">（无翻译结果）</p>
    <div class="footer">由 Compliance LLM Translator 生成</div>
  </div>
</body>
</html>`;
  }

  const sections = groupBySection(items);
  let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>合规翻译结果</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; background: #f5f5f5; color: #333; padding: 2rem; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { text-align: center; color: #1a5276; margin-bottom: 0.5rem; font-size: 2rem; }
    .subtitle { text-align: center; color: #888; margin-bottom: 2rem; font-size: 1rem; }
    .section { background: #fff; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .section-title { color: #1a5276; font-size: 1.3rem; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #3498db; }
    .item { padding: 1rem; border-left: 4px solid #3498db; margin-bottom: 1rem; background: #f8f9fa; border-radius: 4px; }
    .item:last-child { margin-bottom: 0; }
    .label { font-weight: bold; color: #555; font-size: 0.85rem; margin-bottom: 0.3rem; text-transform: uppercase; }
    .original { color: #7f8c8d; font-style: italic; font-size: 0.95rem; }
    .plain-language { color: #27ae60; font-size: 1rem; }
    .consequence { color: #c0392b; font-size: 0.95rem; margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px dashed #ddd; }
    .footer { text-align: center; color: #888; font-size: 0.85rem; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #ddd; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🏥 合规翻译结果</h1>
    <p class="subtitle">医院等级评审标准 · 应知应会通俗版</p>
`;

  for (const [section, sectionItems] of Object.entries(sections)) {
    html += `    <div class="section">\n`;
    html += `      <h2 class="section-title">${escapeHtml(section)}</h2>\n`;

    for (const item of sectionItems) {
      html += `      <div class="item">\n`;
      html += `        <div class="label">📋 原始条款</div>\n`;
      html += `        <div class="original">${escapeHtml(item.original)}</div>\n`;
      html += `        <div class="label" style="margin-top:0.8rem;">💡 通俗解释</div>\n`;
      html += `        <div class="plain-language">${escapeHtml(item.plainLanguage)}</div>\n`;
      html += `        <div class="label" style="margin-top:0.8rem;">⚠️ 违规后果</div>\n`;
      html += `        <div class="consequence">${escapeHtml(item.consequence)}</div>\n`;
      html += `      </div>\n`;
    }

    html += `    </div>\n`;
  }

  html += `    <div class="footer">由 Compliance LLM Translator 生成</div>
  </div>
</body>
</html>`;

  return html;
}

/**
 * Print colored output to console.
 * - Green: section titles
 * - Cyan: original text
 * - Yellow: plain language
 * - Red: consequence
 */
export function printColoredConsole(items: TranslatedRequirement[]): void {
  if (items.length === 0) {
    console.log('\n【合规翻译结果】\n（无翻译结果）\n');
    return;
  }

  console.log('\n' + colors.bright + colors.green + '【合规翻译结果】' + colors.reset + '\n');

  const sections = groupBySection(items);
  let index = 1;

  for (const [section, sectionItems] of Object.entries(sections)) {
    console.log(colors.bright + colors.green + `▶ ${section}` + colors.reset);

    for (const item of sectionItems) {
      console.log(colors.dim + `  [${index}] ` + colors.reset);
      console.log(colors.cyan + `   原始条款: ${item.original}` + colors.reset);
      console.log(colors.yellow + `   通俗语言: ${item.plainLanguage}` + colors.reset);
      console.log(colors.red + `   违规后果: ${item.consequence}` + colors.reset);
      console.log();
      index++;
    }
  }
}

/**
 * Group items by section.
 */
function groupBySection(items: TranslatedRequirement[]): Record<string, TranslatedRequirement[]> {
  const groups: Record<string, TranslatedRequirement[]> = {};

  for (const item of items) {
    const section = item.section || '未分类';
    if (!groups[section]) {
      groups[section] = [];
    }
    groups[section].push(item);
  }

  return groups;
}

/**
 * Escape special characters for Markdown table cells.
 */
function escapeMarkdown(text: string): string {
  return text
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ')
    .replace(/\r/g, '')
    .trim();
}

/**
 * Escape special characters for HTML.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br>')
    .replace(/\r/g, '');
}
