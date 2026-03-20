import OpenAI from 'openai';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Load API key from .env or CLI argument
 * Priority: CLI argument > .env > throw error
 */
export function loadApiKey(apiKeyFromCli?: string): string {
  const apiKey = apiKeyFromCli || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('未设置 API key，请通过 --api-key 参数或 .env 文件设置 OPENAI_API_KEY');
  }
  return apiKey;
}

/**
 * Create OpenAI client with the provided API key
 */
export function createLlmClient(apiKey: string): OpenAI {
  return new OpenAI({ apiKey });
}

/**
 * Retry with exponential backoff
 * @param fn - async function to retry
 * @param maxRetries - maximum number of retries (default 3)
 * @param baseDelayMs - base delay in milliseconds (default 1000)
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Don't retry on non-retryable errors
      if (error?.status === 400 || error?.status === 401 || error?.status === 403) {
        throw error;
      }

      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        console.warn(`API 调用失败，${delay}ms 后重试 (${attempt + 1}/${maxRetries})`);
        await sleep(delay);
      }
    }
  }

  throw lastError || new Error('API 调用失败');
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface LlmResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Call LLM with a single prompt
 * Uses mock response when API key is not set or is a placeholder
 */
export async function callLlm(
  client: OpenAI,
  model: string,
  prompt: string,
  useMock: boolean = false
): Promise<LlmResponse> {
  if (useMock || isMockMode(client)) {
    return getMockResponse(prompt);
  }

  return retryWithBackoff(async () => {
    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });

    const choice = response.choices[0];
    return {
      content: choice?.message?.content || '',
      usage: response.usage ? {
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
      } : undefined,
    };
  });
}

/**
 * Batch call LLM with multiple prompts in a single request
 */
export async function callLlmBatch(
  client: OpenAI,
  model: string,
  prompts: string[],
  useMock: boolean = false
): Promise<LlmResponse[]> {
  if (useMock || isMockMode(client)) {
    return prompts.map(prompt => getMockResponse(prompt));
  }

  // Combine prompts into a single prompt with numbered items
  const combinedPrompt = prompts
    .map((p, i) => `[${i + 1}]\n${p}`)
    .join('\n\n');

  return retryWithBackoff(async () => {
    const response = await client.chat.completions.create({
      model,
      messages: [{
        role: 'user',
        content: `请依次回答以下 ${prompts.length} 个问题，每个回答用 ---SEP--- 分隔：\n\n${combinedPrompt}`
      }],
      temperature: 0.3,
    });

    const content = response.choices[0]?.message?.content || '';
    const parts = content.split('---SEP---').map(s => s.trim()).filter(Boolean);

    // If we got the expected number of responses, use them; otherwise fall back to mock
    if (parts.length >= prompts.length) {
      return parts.slice(0, prompts.length).map(text => ({
        content: text,
        usage: response.usage ? {
          promptTokens: Math.floor(response.usage.prompt_tokens / prompts.length),
          completionTokens: Math.floor(response.usage.completion_tokens / prompts.length),
          totalTokens: Math.floor(response.usage.total_tokens / prompts.length),
        } : undefined,
      }));
    }

    // Fallback: treat entire response as single result
    return [{
      content,
      usage: response.usage ? {
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
      } : undefined,
    }];
  });
}

/**
 * Check if client is using mock mode (placeholder API key)
 */
function isMockMode(client: OpenAI): boolean {
  const key = client.apiKey;
  return !key || key === 'your-key-here' || key === 'sk-mock' || key.startsWith('sk-mock-');
}

/**
 * Generate mock LLM response for testing
 */
function getMockResponse(prompt: string): LlmResponse {
  // Parse the prompt to extract requirement text
  const cleanPrompt = prompt.replace(/<system_prompt>.*?<\/system_prompt>/gs, '').trim();

  return {
    content: `[模拟翻译] ${cleanPrompt.substring(0, 50)}... → 通俗语言版本：这是一条医院合规要求，请遵循执行。违规后果：可能影响评审得分。`,
  };
}
