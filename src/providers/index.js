import { createClaudeProvider } from "./claude.js";
import { createGeminiProvider } from "./gemini.js";
import { createOpenAiProvider } from "./openai.js";

export function createProviders(config) {
  const providers = {};

  if (config.providers.openai.apiKey) {
    providers.openai = createOpenAiProvider(config.providers.openai);
  }

  if (config.providers.claude.apiKey) {
    providers.claude = createClaudeProvider(config.providers.claude);
  }

  if (config.providers.gemini.apiKey) {
    providers.gemini = createGeminiProvider(config.providers.gemini);
  }

  return providers;
}
