import { loadEnv } from "./load-env.js";

const PROVIDERS = ["openai", "claude", "gemini"];

export function loadConfig() {
  loadEnv();

  const telegramToken = required("TELEGRAM_BOT_TOKEN");
  const defaultProvider = pickProvider(process.env.DEFAULT_PROVIDER ?? "openai");

  const config = {
    telegramToken,
    defaultProvider,
    allowedUserIds: parseIdList(process.env.ALLOWED_TELEGRAM_USER_IDS),
    maxMemoryTurns: parsePositiveInt("MAX_MEMORY_TURNS", 12),
    maxOutputTokens: parsePositiveInt("MAX_OUTPUT_TOKENS", 1200),
    requestTimeoutMs: parsePositiveInt("REQUEST_TIMEOUT_MS", 60000),
    providers: {
      openai: {
        name: "openai",
        apiKey: process.env.OPENAI_API_KEY ?? "",
        model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
      },
      claude: {
        name: "claude",
        apiKey: process.env.ANTHROPIC_API_KEY ?? "",
        model: process.env.CLAUDE_MODEL ?? "claude-sonnet-4-6",
      },
      gemini: {
        name: "gemini",
        apiKey: process.env.GEMINI_API_KEY ?? "",
        model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
      },
    },
  };

  if (!config.providers[defaultProvider].apiKey) {
    throw new Error(
      `DEFAULT_PROVIDER is "${defaultProvider}", but its API key is missing. Add the key to .env or change DEFAULT_PROVIDER.`,
    );
  }

  return config;
}

export function isProvider(value) {
  return PROVIDERS.includes(value);
}

export function providerList() {
  return [...PROVIDERS];
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function pickProvider(value) {
  const normalized = value.trim().toLowerCase();
  if (!isProvider(normalized)) {
    throw new Error(`Invalid DEFAULT_PROVIDER "${value}". Use one of: ${PROVIDERS.join(", ")}`);
  }
  return normalized;
}

function parseIdList(value) {
  if (!value?.trim()) {
    return new Set();
  }

  return new Set(
    value
      .split(",")
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isSafeInteger(item) && item > 0),
  );
}

function parsePositiveInt(name, fallback) {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}
