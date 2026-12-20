"use client";
import { useEffect, useRef, useState } from "react";
import { GripHorizontal, ArrowUp, X } from "lucide-react";
import { useFloatingChat } from "./use-floating-chat";
import { ParticleOrb, type Phase } from "./ParticleOrb";
type Message = { role: "assistant" | "user"; content: string };
export default function ChatWidget() {
  const [open, toggle] = useState(false);
  const { dock, point, handlers, moved, togglePosition } =
    useFloatingChat(open);
  const [history, set] = useState<Message[]>([]);
  const [input, edit] = useState("");
  const [busy, loading] = useState(false);
  const [error, warn] = useState("");
  const phase: Phase = busy
    ? history.at(-1)?.role === "user"
      ? "Thinking"
      : "Replying"
    : input.trim()
      ? "Typing"
      : "Ready";
  const log = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, history, error]);
  function close() {
    togglePosition();
    toggle(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }
  async function send(text: string) {
    if (busy || !text.trim()) return;
    const next: Message[] = [
      ...history,
      { role: "user", content: text.trim() },
    ];
    set(next);
    edit("");
    loading(true);
    warn("");
    try {
      const messages = next
        .slice(-5)
        .map((m) => ({ ...m, content: m.content.slice(0, 500) }));
      const result = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(35000),
      });
      if (!result.ok || !result.body)
        throw Error(
          result.status === 429
            ? "Too many questions. Please try again in 10 minutes."
            : "Unable to connect. Please try again.",
        );
      const reader = result.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let content = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        content += chunk.value;
        set([...next, { role: "assistant", content }]);
      }
      if (!content.trim()) throw Error("No response. Please try again.");
    } catch (e) {
      set(history);
      edit(text);
      warn(e instanceof Error ? e.message : "Please try again.");
    } finally {
      loading(false);
    }
  }
  return (
    <div
      ref={dock}
      className="chatDock"
      data-busy={busy}
      style={point ? { ...point, right: "auto", bottom: "auto" } : undefined}
    >
      {!open && (
        <button
          {...handlers}
          title="Tap to chat · Drag to move"
          ref={launcher}
          className="chatButton"
          aria-label="Chat with Shriyash’s assistant"
          aria-expanded={open}
          onClick={(e) => {
            if (e.detail && moved.current) return;
            togglePosition();
            toggle(true);
          }}
        >
          <ParticleOrb phase={phase} />
        </button>
      )}
      {open && (
        <aside
          className="chat"
          aria-label="Portfolio assistant"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <div className="flex items-center gap-3 px-5 py-3 border-b">
            <div className="chatHandle" {...handlers} title="Drag to move">
              {history.length > 0 && <ParticleOrb phase={phase} />}
              <div className="flex-1">
                <strong>Ask about Shriyash</strong>
                <p className="text-xs text-muted-foreground">
                  {history.length ? phase : "Portfolio assistant"}
                </p>
              </div>
              <GripHorizontal size={18} className="text-muted-foreground" />
            </div>
            <button className="p-2" aria-label="Close chat" onClick={close}>
              <X size={20} />
            </button>
          </div>
          <div ref={log} role="log" className="flex-1 overflow-y-auto p-4">
            {!history.length && (
              <div className="chatWelcome">
                <ParticleOrb phase={phase} />
                <span className="chatState">{phase}</span>
                <h2>What would you like to know?</h2>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    "What has he built?",
                    "What’s his tech stack?",
                    "How can I contact him?",
                  ].map((q) => (
                    <button
                      key={q}
                      className="border bg-card px-4 py-2 text-[13px] hover:border-blue-400 transition-colors"
                      onClick={() => send(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {history.map((m, i) => (
              <p className={"bubble " + m.role} key={i}>
                {m.content}
              </p>
            ))}
            {busy && history.at(-1)?.role === "user" && (
              <p role="status">Thinking…</p>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
          <form
            className="flex gap-2 m-3 p-2 border rounded-full bg-card focus-within:border-blue-400 transition-colors"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              autoFocus
              readOnly={busy}
              maxLength={500}
              aria-label="Question"
              placeholder="Ask a question…"
              className="bg-transparent min-w-0 flex-1 px-3 text-base"
              value={input}
              onChange={(e) => edit(e.target.value)}
            />
            <button
              aria-label="Send"
              disabled={!input.trim() || busy}
              className="p-2 rounded-full bg-blue-600 text-white disabled:opacity-50"
            >
              <ArrowUp />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}
