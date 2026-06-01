import { parseProviderError, postJson } from "../utils.js";

export function createOpenAiProvider(config) {
  return {
    async complete({ system, messages, maxOutputTokens, signal }) {
      const response = await postJson(
        "https://api.openai.com/v1/responses",
        {
          model: config.model,
          instructions: system,
          max_output_tokens: maxOutputTokens,
          input: messages.map((message) => ({
            type: "message",
            role: message.role,
            content: message.content,
          })),
        },
        {
          signal,
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(await parseProviderError("OpenAI", response));
      }

      const data = await response.json();
      const text = extractOpenAiText(data);

      if (!text) {
        throw new Error("OpenAI returned an empty response.");
      }

      return text;
    },
  };
}

function extractOpenAiText(data) {
  if (typeof data.output_text === "string") {
    return data.output_text.trim();
  }

  const parts = [];

  for (const item of data.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) {
        parts.push(content.text);
      }
    }
  }

  return parts.join("\n").trim();
}
