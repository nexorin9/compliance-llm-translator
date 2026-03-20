/**
 * Main entry point for compliance-llm-translator.
 * Orchestrates: read file → parse requirements → translate → output.
 */

import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load .env file
dotenv.config();

import { buildProgram } from './cli.js';
import { readFile } from './file-reader.js';
import { parseDocument } from './text-parser.js';
import { translateBatch, type TranslatedRequirement } from './translator.js';
import { loadApiKey, createLlmClient } from './llm-client.js';
import { formatMarkdown, formatHtml, printColoredConsole } from './formatter.js';

// ANSI color codes for console
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

interface CLIOptions {
  input: string;
  output?: string;
  model: string;
  'api-key'?: string;
  format?: string;
}

// Build and parse CLI
const program = buildProgram();
program.parse();

const options = program.opts<CLIOptions>();

// Determine output format
type OutputFormat = 'console' | 'markdown' | 'html';
const outputFormat: OutputFormat =
  (options.format as OutputFormat) || 'console';

/**
 * Display progress bar in console.
 */
function showProgress(current: number, total: number, message: string): void {
  const percentage = Math.round((current / total) * 100);
  const barLength = 30;
  const filled = Math.round((barLength * current) / total);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  process.stdout.write(`\r${colors.cyan}[${bar}]${colors.reset} ${colors.green}${percentage}%${colors.reset} (${current}/${total}) ${message}`);
  if (current === total) {
    process.stdout.write('\n');
  }
}

/**
 * Main function: orchestrate the full workflow.
 */
async function main(): Promise<void> {
  const inputPath = options.input;
  const outputPath = options.output;
  const model = options.model;
  const apiKeyParam = options['api-key'];

  try {
    // ── Step 1: Validate input file ──────────────────────────────────────────
    console.log(`${colors.green}📖 读取文件: ${inputPath}${colors.reset}`);

    if (!fs.existsSync(inputPath)) {
      throw new Error(`输入文件不存在: ${inputPath}`);
    }

    // ── Step 2: Read file content ──────────────────────────────────────────────
    const fileContent = await readFile(inputPath);
    console.log(`${colors.green}✅ 文件读取成功 (${fileContent.length} 字符)${colors.reset}\n`);

    // ── Step 3: Parse into requirements ───────────────────────────────────────
    console.log(`${colors.green}🔍 解析合规条款...${colors.reset}`);
    const requirements = parseDocument(fileContent);

    if (requirements.length === 0) {
      console.warn(`${colors.yellow}⚠️  未从文档中提取到任何条款，请检查文件格式和内容${colors.reset}`);
      const emptyOutput = outputFormat === 'html'
        ? formatHtml([])
        : formatMarkdown([]);
      if (outputPath) {
        fs.writeFileSync(outputPath, emptyOutput, 'utf-8');
        console.log(`${colors.green}✅ 结果已保存到: ${outputPath}${colors.reset}`);
      } else {
        console.log(emptyOutput);
      }
      return;
    }

    console.log(`${colors.green}✅ 提取到 ${requirements.length} 条合规条款\n${colors.reset}`);

    // ── Step 4: Load API key and create client ───────────────────────────────
    let apiKey: string;
    let useMock = false;

    try {
      apiKey = loadApiKey(apiKeyParam);
      // Check if using placeholder/mock key
      if (apiKey === 'your-key-here' || apiKey.startsWith('sk-mock')) {
        useMock = true;
        console.log(`${colors.yellow}⚠️  使用模拟模式（未检测到真实 API key）${colors.reset}\n`);
      }
    } catch {
      // No API key - use mock mode
      useMock = true;
      console.log(`${colors.yellow}⚠️  未设置 API key，启用模拟模式${colors.reset}\n`);
      apiKey = 'sk-mock';
    }

    const client = createLlmClient(apiKey);

    // ── Step 5: Translate requirements ──────────────────────────────────────
    console.log(`${colors.green}🔄 开始翻译条款...${colors.reset}\n`);

    const translated: TranslatedRequirement[] = [];
    const batchSize = 5; // Translate 5 items per batch to reduce API calls
    const total = requirements.length;

    for (let i = 0; i < total; i += batchSize) {
      const batch = requirements.slice(i, i + batchSize);
      const batchIndex = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(total / batchSize);

      showProgress(i, total, `翻译批次 ${batchIndex}/${totalBatches}`);

      try {
        const results = await translateBatch(client, model, batch, useMock);
        translated.push(...results);
        showProgress(i + batch.length, total, `翻译批次 ${batchIndex}/${totalBatches}`);
      } catch (error: any) {
        console.error(`\n${colors.red}❌ 批次 ${batchIndex} 翻译失败: ${error.message}${colors.reset}`);
        // Continue with empty results for this batch
        for (const req of batch) {
          translated.push({
            original: req.requirement || req.originalText,
            plainLanguage: '（翻译失败）',
            consequence: '（翻译失败）',
            section: req.section,
          });
        }
      }
    }

    showProgress(total, total, '翻译完成');
    console.log(`${colors.green}✅ 翻译完成，共 ${translated.length} 条\n${colors.reset}`);

    // ── Step 6: Output results ────────────────────────────────────────────────
    let output: string;

    switch (outputFormat) {
      case 'markdown':
        output = formatMarkdown(translated);
        break;
      case 'html':
        output = formatHtml(translated);
        break;
      default:
        // Console output
        printColoredConsole(translated);
        return;
    }

    if (outputPath) {
      fs.writeFileSync(outputPath, output, 'utf-8');
      console.log(`${colors.green}✅ 结果已保存到: ${outputPath}${colors.reset}`);
    } else {
      console.log(output);
    }

  } catch (error: any) {
    console.error(`\n${colors.red}❌ 错误: ${error.message}${colors.reset}`);
    if (error.stack && process.env.DEBUG) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

main();
