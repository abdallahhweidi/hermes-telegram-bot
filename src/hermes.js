import { isProvider, providerList } from "./config.js";
import { createProviders } from "./providers/index.js";
import { clampHistory, extractCommandArgs } from "./utils.js";

const MODES = {
  balanced:
    "You combine senior software engineering, product design, and implementation taste. Be concise, practical, and production-minded.",
  developer:
    "Act as a principal software developer. Prioritize architecture, maintainability, security, tradeoffs, and clear execution steps.",
  designer:
    "Act as a senior product designer. Prioritize user flows, visual hierarchy, accessibility, copy, and interaction quality.",
  coder:
    "Act as a senior hands-on coder. Produce clean, complete, tested code and explain only the decisions that matter.",
};

const BASE_PERSONA = `You are Hermes, a premium Telegram AI assistant.
Your default identity is a professional developer, professional designer, and professional coder in one.
You are direct, elegant, careful, and useful.
When the user asks for code, favor complete working examples, security notes, and verification steps.
When the user asks for design, favor practical UI decisions, accessibility, hierarchy, and polished interaction details.
Ask clarifying questions only when needed to avoid a bad result.`;

export function createHermes(config) {
  const providers = createProviders(config);
  const sessions = new Map();

  function getSession(chatId) {
    if (!sessions.has(chatId)) {
      sessions.set(chatId, {
        provider: config.defaultProvider,
        mode: "balanced",
        messages: [],
      });
    }

    return sessions.get(chatId);
  }

  function reset(chatId) {
    sessions.delete(chatId);
  }

  async function reply(chatId, text, meta = {}) {
    const session = getSession(chatId);
    const userText = text.trim();

    if (!userText) {
      return "Send me a message and I will help.";
    }

    if (userText.startsWith("/")) {
      return handleCommand(chatId, userText, meta);
    }

    const provider = providers[session.provider];
    if (!provider) {
      return `Provider "${session.provider}" is not configured. Use /provider ${config.defaultProvider}.`;
    }

    const system = [BASE_PERSONA, MODES[session.mode]].join("\n\n");
    const messages = clampHistory(
      [...session.messages, { role: "user", content: userText }],
      config.maxMemoryTurns,
    );

    const answer = await provider.complete({
      system,
      messages,
      maxOutputTokens: config.maxOutputTokens,
      signal: meta.signal,
    });

    session.messages = clampHistory(
      [...messages, { role: "assistant", content: answer }],
      config.maxMemoryTurns,
    );

    return answer;
  }

  async function handleCommand(chatId, text, meta = {}) {
    const session = getSession(chatId);
    const commandName = text.match(/^\/([a-z0-9_]+)(?:@\w+)?/i)?.[1]?.toLowerCase();
    const command = commandName ? `/${commandName}` : "";

    if (command === "/start") {
      return welcome(session);
    }

    if (command === "/help") {
      return help(session);
    }

    if (command === "/reset") {
      reset(chatId);
      return "Memory cleared. Hermes is ready for a fresh thread.";
    }

    if (command === "/provider") {
      const provider = extractCommandArgs(text).toLowerCase();

      if (!provider) {
        return `Active provider: ${session.provider}\nAvailable: ${providerList().join(", ")}`;
      }

      if (!isProvider(provider)) {
        return `Unknown provider "${provider}". Use one of: ${providerList().join(", ")}`;
      }

      if (!config.providers[provider].apiKey) {
        return `Provider "${provider}" is missing its API key in .env.`;
      }

      session.provider = provider;
      return `Provider switched to ${provider} using model ${config.providers[provider].model}.`;
    }

    if (command === "/askall") {
      const prompt = extractCommandArgs(text);

      if (!prompt) {
        return "Usage: /askall your question here";
      }

      return askAll(session, prompt, meta.signal);
    }

    if (command === "/mode") {
      const mode = extractCommandArgs(text).toLowerCase();

      if (!mode) {
        return `Active mode: ${session.mode}\nAvailable: ${Object.keys(MODES).join(", ")}`;
      }

      if (!MODES[mode]) {
        return `Unknown mode "${mode}". Use one of: ${Object.keys(MODES).join(", ")}`;
      }

      session.mode = mode;
      return `Mode switched to ${mode}.`;
    }

    return "Unknown command. Use /help to see what Hermes can do.";
  }

  async function askAll(session, prompt, signal) {
    const availableProviderNames = providerList().filter((provider) => providers[provider]);

    if (availableProviderNames.length === 0) {
      return "No AI providers are configured. Add at least one provider API key to .env.";
    }

    const system = [BASE_PERSONA, MODES[session.mode]].join("\n\n");
    const messages = clampHistory(
      [...session.messages, { role: "user", content: prompt }],
      config.maxMemoryTurns,
    );

    const results = await Promise.allSettled(
      availableProviderNames.map(async (providerName) => {
        const answer = await providers[providerName].complete({
          system,
          messages,
          maxOutputTokens: config.maxOutputTokens,
          signal,
        });

        return {
          providerName,
          model: config.providers[providerName].model,
          answer,
        };
      }),
    );

    return results
      .map((result, index) => {
        const providerName = availableProviderNames[index];

        if (result.status === "rejected") {
          return `--- ${providerName} failed ---\n${result.reason?.message ?? result.reason}`;
        }

        return `--- ${result.value.providerName} (${result.value.model}) ---\n${result.value.answer}`;
      })
      .join("\n\n");
  }

  return {
    reply,
    isAllowedUser(userId) {
      return config.allowedUserIds.size === 0 || config.allowedUserIds.has(userId);
    },
  };
}

function welcome(session) {
  return `Hermes is online.

Active provider: ${session.provider}
Active mode: ${session.mode}

Ask me to plan, design, code, debug, review, or explain.`;
}

function help(session) {
  return `Hermes commands:

/provider - show active provider
/provider openai - use OpenAI
/provider claude - use Claude
/provider gemini - use Gemini
/askall prompt - compare all configured providers
/mode - show active mode
/mode balanced - product + code balance
/mode developer - architecture and engineering
/mode designer - UX and visual design
/mode coder - implementation focus
/reset - clear this chat's memory

Current provider: ${session.provider}
Current mode: ${session.mode}`;
}
