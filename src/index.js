import { loadConfig } from "./config.js";
import { createHermes } from "./hermes.js";
import { TelegramBot } from "./telegram.js";

async function main() {
  const config = loadConfig();
  const hermes = createHermes(config);
  const bot = new TelegramBot({
    token: config.telegramToken,
    timeoutMs: config.requestTimeoutMs,
  });

  console.log("Hermes is starting...");
  console.log(`Default provider: ${config.defaultProvider}`);

  await bot.deleteWebhook();

  await bot.start(async (update) => {
    const message = update.message ?? update.edited_message;
    const text = message?.text;
    const chatId = message?.chat?.id;
    const userId = message?.from?.id;

    if (!text || !chatId || !userId) {
      return;
    }

    if (!hermes.isAllowedUser(userId)) {
      await bot.sendMessage(chatId, "This Hermes bot is private.");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs);

    try {
      await bot.sendChatAction(chatId, "typing");
      const answer = await hermes.reply(chatId, text, { signal: controller.signal });
      await bot.sendMessage(chatId, answer);
    } catch (error) {
      console.error(error);
      await bot.sendMessage(chatId, formatError(error));
    } finally {
      clearTimeout(timer);
    }
  });
}

function formatError(error) {
  if (error?.name === "AbortError") {
    return "The request timed out. Try again with a shorter prompt or a faster provider.";
  }

  return `Hermes hit an error: ${error?.message ?? "Unknown error"}`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
