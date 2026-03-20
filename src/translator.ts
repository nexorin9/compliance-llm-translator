/**
 * Translator for compliance requirements.
 * Converts regulatory clauses into plain language with violation consequences.
 */

import OpenAI from 'openai';
import { callLlm, callLlmBatch, LlmResponse } from './llm-client.js';
import type { RequirementItem } from './text-parser.js';

/**
 * Represents a translated compliance requirement.
 */
export interface TranslatedRequirement {
  /** Original requirement text */
  original: string;
  /** Plain language explanation */
  plainLanguage: string;
  /** Violation consequence */
  consequence: string;
  /** Section heading */
  section: string;
}

/**
 * Translate a single requirement into plain language.
 */
export async function translateRequirement(
  client: OpenAI,
  model: string,
  requirement: RequirementItem,
  useMock?: boolean
): Promise<TranslatedRequirement> {
  const prompt = buildSinglePrompt(requirement);

  const response = await callLlm(client, model, prompt, useMock);

  return parseSingleResponse(requirement, response.content);
}

/**
 * Translate multiple requirements in a single API call.
 * Uses ---SEP--- to delimit individual responses.
 */
export async function translateBatch(
  client: OpenAI,
  model: string,
  requirements: RequirementItem[],
  useMock?: boolean
): Promise<TranslatedRequirement[]> {
  if (requirements.length === 0) return [];

  const prompts = requirements.map(r => buildSinglePrompt(r));

  const responses = await callLlmBatch(client, model, prompts, useMock);

  return requirements.map((req, i) => {
    const content = responses[i]?.content ?? '';
    return parseSingleResponse(req, content);
  });
}

// ─── Private helpers ─────────────────────────────────────────────────────────

/**
 * Build prompt for single requirement translation.
 */
function buildSinglePrompt(requirement: RequirementItem): string {
  const { section, requirement: reqText, originalText } = requirement;

  return `<system_prompt>
你是一个医院合规顾问，专门将监管条款翻译成一线员工能看懂的大白话。

任务：将以下监管条款翻译成通俗语言，并说明违规后果。

要求：
1. 输出必须是有效的 JSON 对象，不要包含任何其他文字
2. JSON 字段：
   - "original": 原始条款文本（原样保留，不翻译）
   - "plainLanguage": 通俗语言版本（用一线员工能听懂的话解释这条要求是什么意思、要做什么、用在哪里）
   - "consequence": 违规后果（违反这条规定会怎样？扣分、罚款、停业、责任人处分等）
3. 语言：输出全部使用简体中文，避免翻译腔
4. plainLanguage 应该像同事在茶水间跟你解释一样自然
5. consequence 要具体，不要泛泛而谈

示例输入：
章节：首诊负责制度
条款：首诊医师应当负责患者的首诊诊疗工作，不得推诿或延误诊治。

示例输出：
{
  "original": "首诊医师应当负责患者的首诊诊疗工作，不得推诿或延误诊治。",
  "plainLanguage": "患者第一次来看病，哪个医生接诊，这个医生就要负责到底。不能因为觉得麻烦就让他去别的科室或医院。如果患者情况紧急，更不能耽误，要马上处理。",
  "consequence": "推诿患者导致延误诊治的，情节严重者可暂停执业资格；造成医疗事故的，依法追究医疗事故责任。"
}

现在开始翻译：
</system_prompt>
章节：${section}
条款：${reqText || originalText}
`;
}

/**
 * Parse LLM response for a single requirement.
 * Attempts JSON parse first, falls back to heuristic extraction.
 */
function parseSingleResponse(
  requirement: RequirementItem,
  content: string
): TranslatedRequirement {
  // Try JSON parse first
  const json = extractJson(content);
  if (json) {
    return {
      original: json.original || requirement.requirement || requirement.originalText,
      plainLanguage: json.plainLanguage || '（翻译失败，请检查输出）',
      consequence: json.consequence || '（未提供违规后果）',
      section: requirement.section,
    };
  }

  // Fallback: return original with placeholder
  return {
    original: requirement.requirement || requirement.originalText,
    plainLanguage: content.substring(0, 200),
    consequence: '（翻译解析失败，请检查输出格式）',
    section: requirement.section,
  };
}

/**
 * Extract JSON object from LLM response content.
 * Handles responses wrapped in markdown code fences.
 */
function extractJson(content: string): Record<string, string> | null {
  // Remove markdown code fences if present
  const withoutFences = content
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  // Try direct parse
  try {
    const parsed = JSON.parse(withoutFences);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Try to find JSON object in content
    const match = withoutFences.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as Record<string, string>;
      } catch {
        // Continue to fallback
      }
    }
  }

  return null;
}
