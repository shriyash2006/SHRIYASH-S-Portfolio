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

let retryMetaAt = 0;

async function* streamMeta(messages: ChatMessage[], signal: AbortSignal) {
  const response = await fetch("https://api.meta.ai/v1/chat/completions", {
    method: "POST",
    signal,
    redirect: "error",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + process.env.MODEL_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "muse-spark-1.3",
      reasoning_effort: "minimal",
      messages,
      stream: true,
      max_completion_tokens: 500,
    }),
  });
  if (!response.ok || !response.body) {
    if ([401, 402, 403, 429].includes(response.status))
      retryMetaAt = Date.now() + 60000;
    await response.body?.cancel();
    throw new Error("Meta unavailable");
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
        if (event.error) throw new Error("Meta stream interrupted");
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
  if (process.env.MODEL_API_KEY && Date.now() >= retryMetaAt) {
    const deadline = new AbortController();
    const timer = setTimeout(() => deadline.abort(), 5000);
    let started = false;
    try {
      for await (const chunk of streamMeta(
        messages,
        AbortSignal.any([signal, deadline.signal]),
      )) {
        clearTimeout(timer);
        started = true;
        yield chunk;
      }
      if (started) return;
    } catch (error) {
      // Never splice two providers' answers together.
      if (started || signal.aborted) throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  yield* streamGemini(messages, signal);
}
