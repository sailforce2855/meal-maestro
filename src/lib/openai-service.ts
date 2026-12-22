import { OpenAI } from "openai";
import { ApplicationError, ErrorCode } from "@/lib/types/error-types";

export interface OpenAIUsageData {
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface OpenAICompletionWithUsage {
  completion: OpenAI.Chat.Completions.ChatCompletion;
  usage: OpenAIUsageData;
}

export class OpenAITimeoutError extends ApplicationError {
  public readonly isRetryable = true;

  constructor(message: string = "OpenAI request timed out - please try again") {
    super(
      ErrorCode.TIMEOUT_ERROR,
      message,
      "OpenAI",
      "createChatCompletion"
    );
    this.name = "OpenAITimeoutError";
    Object.setPrototypeOf(this, OpenAITimeoutError.prototype);
  }
}

// AI provider configuration
// Uses OpenRouter when OPENROUTER_API_KEY is set, otherwise OpenAI directly.
// Model names come from env so models can be switched without code changes.
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const USE_OPENROUTER = Boolean(OPENROUTER_API_KEY);
const AI_API_KEY = USE_OPENROUTER ? OPENROUTER_API_KEY : process.env.OPENAI_API_KEY || "";
const AI_BASE_URL =
  process.env.AI_BASE_URL || (USE_OPENROUTER ? "https://openrouter.ai/api/v1" : undefined);
const DEFAULT_MODEL = USE_OPENROUTER ? "openai/gpt-4o-mini" : "gpt-5.6-luna";
const OPENAI_TEXT_MODEL = process.env.AI_TEXT_MODEL || DEFAULT_MODEL; // For text-only conversations
const OPENAI_VISION_MODEL = process.env.AI_VISION_MODEL || OPENAI_TEXT_MODEL; // For requests with images
// Reasoning models spend part of this budget on thinking, so it is configurable.
const OPENAI_MAX_COMPLETION_TOKENS = parseInt(process.env.AI_MAX_COMPLETION_TOKENS || "2000", 10);
const OPENAI_REASONING_EFFORT = (process.env.AI_REASONING_EFFORT || undefined) as
  | OpenAI.Chat.Completions.ChatCompletionCreateParams["reasoning_effort"]
  | undefined;
const OPENAI_TEMPERATURE = parseFloat("0.9");
// OpenRouter-only: never route to providers that collect user data. If no provider
// qualifies, the request fails instead of falling back to one that does.
const OPENROUTER_OPTIONS = USE_OPENROUTER
  ? { provider: { data_collection: "deny" as const } }
  : {};

// Only the gpt-5.x family needs reasoning disabled for function tools.
function needsReasoningDisabled(model: string): boolean {
  return /(^|\/)gpt-5/.test(model);
}

if (!AI_API_KEY) {
  console.error(
    "Missing OPENROUTER_API_KEY (or OPENAI_API_KEY) environment variable. Please set it in your .env.local file."
  );
}

// Initialize client with timeout
export const openai = new OpenAI({
  apiKey: AI_API_KEY,
  baseURL: AI_BASE_URL,
  timeout: 50000, // 50 second timeout (reasoning models can be slow)
  defaultHeaders: USE_OPENROUTER
    ? {
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
        "X-Title": "Meal Maestro",
      }
    : undefined,
});

// Helper function to detect if the current request contains images
// Only checks the last user message to determine if vision model is needed
function hasImagesInCurrentRequest(messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[]): boolean {
  // Find the last user message (which would be the current request)
  const lastUserMessage = [...messages].reverse().find(message => message.role === 'user');
  
  if (lastUserMessage && Array.isArray(lastUserMessage.content)) {
    return lastUserMessage.content.some(content => 
      typeof content === 'object' && 
      content !== null && 
      'type' in content && 
      content.type === 'image_url'
    );
  }
  return false;
}

// OpenAI API wrapper with usage tracking and automatic model selection
export async function createChatCompletion(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  tools?: OpenAI.Chat.Completions.ChatCompletionCreateParams["tools"],
  toolChoice?: OpenAI.Chat.Completions.ChatCompletionCreateParams["tool_choice"]
): Promise<OpenAICompletionWithUsage> {
  try {
    // Automatically select model based on current request content only
    const useVisionModel = hasImagesInCurrentRequest(messages);
    const selectedModel = useVisionModel ? OPENAI_VISION_MODEL : OPENAI_TEXT_MODEL;
    
    console.log(`🤖 [OpenAI Service] Using model: ${selectedModel} (current request has images: ${useVisionModel})`);
    
    // Create a promise race with timeout
    const completionPromise = openai.chat.completions.create({
      model: selectedModel,
      messages,
      tools,
      tool_choice: toolChoice || (tools ? "auto" : undefined),
      // Chat Completions only permits this model's function tools without reasoning.
      // Other reasoning models (e.g. Mistral 5 Flash) can't disable reasoning, but
      // AI_REASONING_EFFORT=low keeps it from using up the whole token budget.
      reasoning_effort:
        tools?.length && needsReasoningDisabled(selectedModel)
          ? "none"
          : OPENAI_REASONING_EFFORT,
      max_completion_tokens: OPENAI_MAX_COMPLETION_TOKENS,
      temperature: OPENAI_TEMPERATURE,
      ...OPENROUTER_OPTIONS,
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new OpenAITimeoutError()), 55000); // 55 second timeout (5s buffer before Vercel 60s limit)
    });

    const completion = await Promise.race([completionPromise, timeoutPromise]) as OpenAI.Chat.Completions.ChatCompletion;

    if (process.env.AI_DEBUG) {
      const choice = completion.choices[0];
      console.log(
        "🔍 [OpenAI Service] response",
        JSON.stringify({
          model: selectedModel,
          finish: choice?.finish_reason,
          content: choice?.message?.content?.slice(0, 300) ?? null,
          toolCalls: choice?.message?.tool_calls?.map((t) =>
            t.type === "function" ? t.function.name : t.type
          ),
          toolsOffered: tools?.length ?? 0,
          toolChoice,
          usage: completion.usage,
        })
      );
    }

    if (
      completion.choices[0]?.finish_reason === "length" &&
      !completion.choices[0]?.message?.content &&
      !completion.choices[0]?.message?.tool_calls?.length
    ) {
      console.warn(
        `🟡 [OpenAI Service] ${selectedModel} hit the token limit (${OPENAI_MAX_COMPLETION_TOKENS}) before answering. ` +
          "Raise AI_MAX_COMPLETION_TOKENS or lower AI_REASONING_EFFORT."
      );
    }

    // Extract usage data from the response
    const usage: OpenAIUsageData = {
      model: selectedModel,
      promptTokens: completion.usage?.prompt_tokens || 0,
      completionTokens: completion.usage?.completion_tokens || 0,
      totalTokens: completion.usage?.total_tokens || 0,
    };


    return {
      completion,
      usage
    };
  } catch (error) {
    console.error("🔴 [OpenAI] API error:", error);

    // Handle timeout errors specifically
    if (error instanceof OpenAITimeoutError) {
      throw error; // Pass through our structured timeout error
    }

    // Handle other timeout-like errors
    if (error instanceof Error && error.message.includes("timeout")) {
      throw new OpenAITimeoutError("OpenAI request timed out - please try again");
    }

    throw error;
  }
}

// Legacy function for backward compatibility (returns only completion)
export async function createChatCompletionLegacy(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  tools?: OpenAI.Chat.Completions.ChatCompletionCreateParams["tools"]
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  const { completion } = await createChatCompletion(messages, tools);
  return completion;
}

// Helper function to validate OpenAI configuration
export function validateOpenAIConfig(): { valid: boolean; error?: string } {
  if (!AI_API_KEY) {
    return {
      valid: false,
      error: "Missing OPENROUTER_API_KEY (or OPENAI_API_KEY) environment variable",
    };
  }

  if (!OPENAI_TEXT_MODEL || !OPENAI_VISION_MODEL) {
    return { valid: false, error: "Missing OpenAI model configuration" };
  }

  return { valid: true };
}
