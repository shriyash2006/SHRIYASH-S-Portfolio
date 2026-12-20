// Run with Node 22.18+ (native TypeScript stripping).
import test from "node:test";
import assert from "node:assert/strict";
import { streamChat } from "../lib/ai-provider.ts";

test("Meta streams split events and falls back during billing outages", async (t) => {
  const original = {
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    MODEL_API_KEY: process.env.MODEL_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  };
  t.after(() => {
    for (const [name, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  delete process.env.GROQ_API_KEY;
  process.env.MODEL_API_KEY = "test-meta";
  process.env.GEMINI_API_KEY = "test-fallback";
  let available = true;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push(new URL(url).host);
    if (new URL(url).host === "api.meta.ai") {
      assert.equal(options.headers.Authorization, "Bearer test-meta");
      if (!available) return new Response(null, { status: 402 });
      return new Response(
        new ReadableStream({
          start(c) {
            for (const chunk of [
              'data: {"choices":[{"delta":',
              '{"content":"Hello"}}]}\n\ndata: [DONE]\n\n',
            ])
              c.enqueue(new TextEncoder().encode(chunk));
            c.close();
          },
        }),
      );
    }
    return new Response(
      'data: {"candidates":[{"content":{"parts":[{"text":"Backup"}]}}]}\n\n',
    );
  });
  async function chat() {
    let answer = "";
    for await (const chunk of streamChat(
      [{ role: "user", content: "Hi" }],
      new AbortController().signal,
    ))
      answer += chunk.content;
    return answer;
  }
  assert.equal(await chat(), "Hello");
  available = false;
  assert.equal(await chat(), "Backup");
  assert.equal(await chat(), "Backup");
  assert.deepEqual(calls, [
    "api.meta.ai",
    "api.meta.ai",
    "generativelanguage.googleapis.com",
    "generativelanguage.googleapis.com",
  ]);
});

test("Groq returns only answer text and skips backups when fast", async (t) => {
  const old = process.env.GROQ_API_KEY;
  t.after(() => {
    if (old === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = old;
  });
  process.env.GROQ_API_KEY = "test-groq";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push(new URL(url).host);
    assert.equal(options.headers.Authorization, "Bearer test-groq");
    return new Response(
      'data: {"choices":[{"delta":{"reasoning":"hidden"}}]}\n\ndata: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: [DONE]\n\n',
    );
  });
  let answer = "";
  for await (const chunk of streamChat(
    [{ role: "user", content: "Hi" }],
    new AbortController().signal,
  ))
    answer += chunk.content;
  assert.equal(answer, "Hi");
  assert.deepEqual(calls, ["api.groq.com"]);
});
