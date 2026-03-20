/**
 * CLI argument parsing for compliance-llm-translator.
 * Exports the configured commander program for use by index.ts.
 */

import { Command } from 'commander';

/**
 * Build and configure the CLI program.
 * Does NOT call .parse() - that's done in index.ts.
 */
export function buildProgram(): Command {
  const program = new Command();

  program
    .name('compliance-llm-translator')
    .description('将医院等级评审标准/飞行检查清单翻译为通俗语言，帮助一线员工理解合规要求')
    .version('1.0.0')
    .requiredOption('-i, --input <path>', '输入文件路径（支持 PDF、TXT、Markdown）')
    .option('-o, --output <path>', '输出文件路径（默认为 stdout）')
    .option('-m, --model <model>', 'LLM 模型名称', 'gpt-4o-mini')
    .option('-k, --api-key <key>', 'OpenAI API Key（默认从 .env 读取）')
    .option('-f, --format <type>', '输出格式: console, markdown, html', 'console');

  return program;
}
