import { parseProviderError, postJson } from "../utils.js";

export function createGeminiProvider(config) {
  return {
    async complete({ system, messages, maxOutputTokens, signal }) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model,
      )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

      const response = await postJson(
        endpoint,
        {
          systemInstruction: {
            parts: [{ text: system }],
          },
          contents: messages.map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content }],
          })),
          generationConfig: {
            maxOutputTokens,
          },
        },
        { signal },
      );

      if (!response.ok) {
        throw new Error(await parseProviderError("Gemini", response));
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter(Boolean)
        .join("\n")
        .trim();

      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      return text;
    },
  };
}
