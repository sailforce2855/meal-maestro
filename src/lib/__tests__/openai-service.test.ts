import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("openai", () => ({
  OpenAI: class {
    chat = { completions: { create } };
  },
}));

async function sendMessage() {
  const { createChatCompletion } = await import("@/lib/openai-service");
  await createChatCompletion([{ role: "user", content: "Hello" }]);
  return create.mock.calls[0][0];
}

describe("createChatCompletion provider privacy", () => {
  beforeEach(() => {
    vi.resetModules();
    create.mockReset();
    create.mockResolvedValue({
      choices: [{ finish_reason: "stop", message: { content: "Hi" } }],
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("excludes data-collecting providers when using OpenRouter", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "test-key");

    expect(await sendMessage()).toMatchObject({
      provider: { data_collection: "deny" },
    });
  });

  it("does not send OpenRouter options to OpenAI directly", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "test-key");

    expect(await sendMessage()).not.toHaveProperty("provider");
  });
});
