// Start Next.js first, then run node --test tests/portfolio-smoke.mjs
import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.TEST_ORIGIN || "http://localhost:3000";
const ask = (messages) =>
  fetch(base + "/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
const question = (content) => ({ role: "user", content });

test("suggestions work without AI and accept follow-up history", async () => {
  const messages = [question("What has he built?")];
  const result = await ask(messages);
  assert.equal(result.status, 200);
  const answer = await result.text();
  assert.match(answer, /ScriptLyra/);
  const followup = await ask([
    ...messages,
    { role: "assistant", content: answer },
    question("How can I contact him?"),
  ]);
  assert.match(await followup.text(), /@gmail.com/);
  assert.match(
    await (await ask([question("What’s his tech stack?")])).text(),
    /TypeScript/,
  );
});

test("chat rejects oversized messages", async () => {
  assert.equal((await ask([question("x".repeat(501))])).status, 400);
});

test("public GitHub activity is available and ordered by push date", async () => {
  const { repos, links } = await (await fetch(base + "/api/activity")).json();
  assert.ok(repos?.length);
  assert.ok(links.every((link) => link.url.startsWith("https://")));
  assert.ok(
    repos.every(
      (repo, index) =>
        !repo.fork &&
        !repo.archived &&
        (!index || repo.pushed_at <= repos[index - 1].pushed_at),
    ),
  );
});
