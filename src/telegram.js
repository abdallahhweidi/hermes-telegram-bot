import { parseProviderError, postJson, splitTelegramMessage } from "./utils.js";

export class TelegramBot {
  constructor({ token, timeoutMs }) {
    this.token = token;
    this.timeoutMs = timeoutMs;
    this.offset = 0;
    this.baseUrl = `https://api.telegram.org/bot${token}`;
    this.stopped = false;
  }

  async deleteWebhook() {
    const response = await postJson(`${this.baseUrl}/deleteWebhook`, {
      drop_pending_updates: false,
    });

    if (!response.ok) {
      throw new Error(await parseProviderError("Telegram", response));
    }
  }

  async start(onUpdate) {
    console.log("Hermes is listening for Telegram updates.");

    while (!this.stopped) {
      try {
        const updates = await this.getUpdates();

        for (const update of updates) {
          this.offset = update.update_id + 1;
          await onUpdate(update);
        }
      } catch (error) {
        console.error(error);
        await sleep(2000);
      }
    }
  }

  stop() {
    this.stopped = true;
  }

  async getUpdates() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs + 5000);

    try {
      const response = await postJson(
        `${this.baseUrl}/getUpdates`,
        {
          offset: this.offset,
          timeout: 30,
          allowed_updates: ["message", "edited_message"],
        },
        { signal: controller.signal },
      );

      if (!response.ok) {
        throw new Error(await parseProviderError("Telegram", response));
      }

      const data = await response.json();
      return data.result ?? [];
    } finally {
      clearTimeout(timer);
    }
  }

  async sendChatAction(chatId, action) {
    const response = await postJson(`${this.baseUrl}/sendChatAction`, {
      chat_id: chatId,
      action,
    });

    if (!response.ok) {
      throw new Error(await parseProviderError("Telegram", response));
    }
  }

  async sendMessage(chatId, text) {
    for (const chunk of splitTelegramMessage(text)) {
      const response = await postJson(`${this.baseUrl}/sendMessage`, {
        chat_id: chatId,
        text: chunk,
        disable_web_page_preview: true,
      });

      if (!response.ok) {
        throw new Error(await parseProviderError("Telegram", response));
      }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
