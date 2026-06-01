export async function postJson(url, body, options = {}) {
  return fetch(url, {
    method: "POST",
    signal: options.signal,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    body: JSON.stringify(body),
  });
}

export async function parseProviderError(provider, response) {
  const text = await response.text();

  try {
    const data = JSON.parse(text);
    const message =
      data.error?.message ??
      data.error?.status ??
      data.description ??
      data.message ??
      JSON.stringify(data);

    return `${provider} error ${response.status}: ${message}`;
  } catch {
    return `${provider} error ${response.status}: ${text || response.statusText}`;
  }
}

export function clampHistory(messages, maxTurns) {
  const maxMessages = maxTurns * 2;
  const clamped = messages.length <= maxMessages ? messages : messages.slice(messages.length - maxMessages);

  if (clamped[0]?.role === "assistant") {
    return clamped.slice(1);
  }

  return clamped;
}

export function extractCommandArgs(text) {
  return text.replace(/^\/\w+(?:@\w+)?\s*/u, "").trim();
}

export function splitTelegramMessage(text) {
  const maxLength = 3900;
  const chunks = [];
  let remaining = text || " ";

  while (remaining.length > maxLength) {
    let splitAt = remaining.lastIndexOf("\n\n", maxLength);

    if (splitAt < maxLength * 0.5) {
      splitAt = remaining.lastIndexOf("\n", maxLength);
    }

    if (splitAt < maxLength * 0.5) {
      splitAt = remaining.lastIndexOf(" ", maxLength);
    }

    if (splitAt < 1) {
      splitAt = maxLength;
    }

    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }

  return chunks;
}
