export interface ChatMessage {
  role: "system" | "assistant" | "user";
  content: string;
}

export interface ChatResponseChunk {
  content: string;
}

/**
 * Sends a chat request to the Google Gemini REST API and streams the response.
 * Maps our internal ChatMessage format to Gemini's `contents` + `systemInstruction` format.
 */
async function* streamGemini(
  messages: ChatMessage[],
  signal: AbortSignal,
): AsyncGenerator<ChatResponseChunk> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set in environment variables.");
  }

  // Separate the system prompt from the conversation messages
  const systemMessages = messages.filter((m) => m.role === "system");
  const conversationMessages = messages.filter((m) => m.role !== "system");

  // Build Gemini `contents` array — only 'user' and 'model' roles are valid
  const contents = conversationMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  // Build optional systemInstruction from any system messages
  const systemInstruction =
    systemMessages.length > 0
      ? { parts: [{ text: systemMessages.map((m) => m.content).join("\n\n") }] }
      : undefined;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 500,
    },
  };

  if (systemInstruction) {
    body.systemInstruction = systemInstruction;
  }

  // Retry logic for transient errors (503 UNAVAILABLE, 429 rate limit)
  const MAX_RETRIES = 3;
  let response: Response | null = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    response = await fetch(url, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      break; // Success — proceed to streaming
    }

    // Retry only on transient server errors
    if (
      (response.status === 503 || response.status === 429) &&
      attempt < MAX_RETRIES - 1
    ) {
      // Exponential backoff: 1s, 2s, 4s
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }

    // Non-retryable error or final attempt exhausted
    const text = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${text}`);
  }

  if (!response || !response.ok) {
    throw new Error("Gemini API failed after retries.");
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  if (!reader) {
    throw new Error("Failed to get response stream reader");
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE: each event is separated by double newline
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.replace(/^data:\s*/, "").trim();
      if (!data || data === "[DONE]") continue;

      try {
        const parsed = JSON.parse(data);
        // Gemini SSE response: candidates[0].content.parts[0].text
        const text: string | undefined =
          parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          yield { content: text };
        }
      } catch {
        // Ignore malformed SSE lines
      }
    }
  }
}

type Provider = "groq" | "meta" | "gemini";
const retryAt: Record<Provider, number> = { groq: 0, meta: 0, gemini: 0 };

async function* streamCompletion(
  provider: "groq" | "meta",
  messages: ChatMessage[],
  signal: AbortSignal,
) {
  const groq = provider === "groq";
  const endpoint = groq
    ? "https://api.groq.com/openai/v1/chat/completions"
    : "https://api.meta.ai/v1/chat/completions";
  const key = groq ? process.env.GROQ_API_KEY : process.env.MODEL_API_KEY;
  const response = await fetch(endpoint, {
    method: "POST",
    signal,
    redirect: "error",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(groq
        ? {
            model: "openai/gpt-oss-20b",
            reasoning_effort: "low",
            include_reasoning: false,
          }
        : { model: "muse-spark-1.3", reasoning_effort: "minimal" }),
      messages,
      stream: true,
      max_completion_tokens: 500,
    }),
  });
  if (!response.ok || !response.body) {
    if ([401, 402, 403, 429].includes(response.status))
      retryAt[provider] = Date.now() + 60000;
    await response.body?.cancel();
    throw new Error("Provider unavailable");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      pending += value ?? "";
      const lines = pending.split("\n");
      pending = done ? "" : lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") return;
        if (!payload) continue;
        const event = JSON.parse(payload);
        if (event.error) throw new Error("Provider stream interrupted");
        const content = event.choices?.[0]?.delta?.content;
        if (typeof content === "string" && content) yield { content };
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export async function* streamChat(
  messages: ChatMessage[],
  signal: AbortSignal,
) {
  const keys = {
    groq: process.env.GROQ_API_KEY,
    meta: process.env.MODEL_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
  };
  const providers = (Object.keys(keys) as Provider[]).filter(
    (p) => keys[p] && Date.now() >= retryAt[p],
  );
  if (!providers.length) throw Error("No available provider");
  // Give the preferred provider a head start. Start the next on failure or delay.
  const controllers = providers.map(() => new AbortController());
  const deadline = AbortSignal.timeout(9000);
  const wake = providers.map(() => new AbortController());
  async function first(provider: Provider, index: number) {
    const controller = controllers[index];
    const combined = AbortSignal.any([signal, controller.signal]);
    if (index) {
      const gate = AbortSignal.any([
        combined,
        wake[index].signal,
        AbortSignal.timeout(index * 1200),
      ]);
      if (!gate.aborted)
        await new Promise<void>((resolve) =>
          gate.addEventListener("abort", () => resolve(), { once: true }),
        );
    }
    combined.throwIfAborted();
    const expire = () => controller.abort();
    deadline.addEventListener("abort", expire, { once: true });
    try {
      const iterator =
        provider === "gemini"
          ? streamGemini(messages, combined)
          : streamCompletion(provider, messages, combined);
      while (true) {
        const result = await iterator.next();
        if (result.done) throw Error("Empty reply");
        if (result.value.content.trim())
          return { index, iterator, chunk: result.value };
      }
    } catch (error) {
      if (!combined.aborted) wake[index + 1]?.abort();
      throw error;
    } finally {
      deadline.removeEventListener("abort", expire);
    }
  }
  try {
    const winner = await Promise.any(providers.map(first));
    controllers.forEach((controller, index) => {
      if (index !== winner.index) controller.abort();
    });
    yield winner.chunk;
    yield* winner.iterator;
  } finally {
    controllers.forEach((c) => c.abort());
  }
}
