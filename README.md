# Hermes Telegram AI Bot

Hermes is a polished Telegram assistant that can route conversations to OpenAI, Anthropic Claude, or Google Gemini. It ships with a senior developer, designer, and coder persona, per-chat memory, provider switching, basic access control, and no runtime npm dependencies.

## Features

- Telegram long-polling bot using the official Bot API.
- Multi-provider adapters for OpenAI Responses API, Claude Messages API, and Gemini Generate Content API.
- `/provider openai`, `/provider claude`, or `/provider gemini` per chat.
- `/askall your prompt` to compare every configured provider.
- `/mode balanced`, `/mode developer`, `/mode designer`, or `/mode coder`.
- `/reset` clears the chat memory.
- Optional `ALLOWED_TELEGRAM_USER_IDS` gate for private usage.
- Message splitting for Telegram's length limits.

## Requirements

- Node.js 20 or newer.
- A Telegram bot token from [BotFather](https://t.me/BotFather).
- At least one provider API key.

## Setup

1. Copy the sample environment file:

   ```bash
   cp .env.example .env
   ```

2. Fill in `TELEGRAM_BOT_TOKEN` and at least one API key in `.env`.

3. Start Hermes:

   ```bash
   npm start
   ```

   You can also run the bot directly:

   ```bash
   node src/index.js
   ```

## Telegram Commands

```text
/start      Show the welcome message
/help       Show available commands
/provider   Show or change AI provider
/askall     Ask all configured providers
/mode       Show or change Hermes persona mode
/reset      Clear conversation memory for this chat
```

Examples:

```text
/provider claude
/mode coder
Build me a production-ready Express auth middleware.
/askall Which architecture should I use for a SaaS dashboard?
```

## Provider Notes

The default model names are intentionally stored in `.env` so you can update them without touching code:

- OpenAI: `OPENAI_MODEL=gpt-5-mini`
- Claude: `CLAUDE_MODEL=claude-sonnet-4-6`
- Gemini: `GEMINI_MODEL=gemini-2.5-flash`

Useful provider docs:

- [OpenAI Models](https://platform.openai.com/docs/models)
- [OpenAI Responses API](https://platform.openai.com/docs/api-reference/responses/create)
- [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models)
- [Gemini Models](https://ai.google.dev/gemini-api/docs/models)

## Production Tips

- Set `ALLOWED_TELEGRAM_USER_IDS` before deploying.
- Run the bot under a process manager such as PM2, systemd, Docker, or your host's worker service.
- Use one bot token per environment.
- Keep `.env` out of git.
- For high-traffic usage, replace in-memory chat state with Redis or a database.
