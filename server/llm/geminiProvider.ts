import { GoogleGenAI } from '@google/genai';
import type { LlmGenerateRequest, LlmGenerateResult, LlmProvider } from './types.ts';

let sharedAi: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to enable AI features.'
    );
  }
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAi;
}

export class GeminiLlmProvider implements LlmProvider {
  readonly name = 'gemini';
  readonly model = process.env.GEMINI_TEXT_MODEL || 'gemini-helium';

  async generateText(req: LlmGenerateRequest): Promise<LlmGenerateResult> {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: this.model,
      input: req.prompt,
      system_instruction: req.systemInstruction,
      store: false,
      ...(req.thinkingLevel
        ? { generation_config: { thinking_level: req.thinkingLevel } }
        : {}),
      ...(req.responseSchema
        ? {
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: req.responseSchema,
            },
          }
        : {}),
    });

    const text = interaction.output_text?.trim() ?? '';
    if (!text) {
      throw new Error('The language model returned an empty response.');
    }

    return { text, model: this.model, provider: this.name };
  }
}

export class OllamaProviderStub implements LlmProvider {
  readonly name = 'ollama';
  readonly model = process.env.OLLAMA_MODEL || 'qwen3:8b';

  async generateText(): Promise<LlmGenerateResult> {
    throw new Error(
      'Ollama provider is not enabled in this runtime. Set LLM_PROVIDER=gemini to use Gemini, or deploy with an accessible OLLAMA_BASE_URL.'
    );
  }
}

export function getActiveLlmProvider(): LlmProvider {
  const configured = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (configured === 'ollama') {
    return new OllamaProviderStub();
  }
  return new GeminiLlmProvider();
}
