import { parseProviderError, postJson } from "../utils.js";

export function createClaudeProvider(config) {
  return {
    async complete({ system, messages, maxOutputTokens, signal }) {
      const response = await postJson(
        "https://api.anthropic.com/v1/messages",
        {
          model: config.model,
          system,
          max_tokens: maxOutputTokens,
          messages: messages.map((message) => ({
            role: message.role === "assistant" ? "assistant" : "user",
            content: message.content,
          })),
        },
        {
          signal,
          headers: {
            "x-api-key": config.apiKey,
            "anthropic-version": "2023-06-01",
          },
        },
      );

      if (!response.ok) {
        throw new Error(await parseProviderError("Claude", response));
      }

      const data = await response.json();
      const text = data.content
        ?.filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n")
        .trim();

      if (!text) {
        throw new Error("Claude returned an empty response.");
      }

      return text;
    },
  };
}
