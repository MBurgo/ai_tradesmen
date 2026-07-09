"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  businessName: string;
  ownerName: string;
  phone: string;
  mark: string;
  greeting: string;
  quickReplies: string[];
}

interface Msg {
  role: "user" | "assistant";
  content: string;
}

export default function EnquiryWidget({
  businessName,
  ownerName,
  phone,
  mark,
  greeting,
  quickReplies,
}: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    const next = [...messages, { role: "user" as const, content: clean }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      if (data.demo) setDemo(true);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply ?? "Sorry, could you try that again?" },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: `Sorry, I dropped out there. Give us a call on ${phone} and we'll get you sorted.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const showQuick = messages.length <= 1;

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="Chat with us">
          💬 Ask us anything
        </button>
      )}

      {open && (
        <div className="chat-panel" role="dialog" aria-label={`${businessName} enquiry chat`}>
          <div className="chat-head">
            <div className="avatar">{mark}</div>
            <div>
              <div className="who">{businessName}</div>
              <div className="status">
                <span className="dot" /> Typically replies instantly
              </div>
            </div>
            <button className="close" onClick={() => setOpen(false)} aria-label="Close chat">
              ×
            </button>
          </div>

          <div className="chat-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role === "user" ? "user" : "bot"}`}>
                {m.content}
              </div>
            ))}
            {busy && (
              <div className="typing" aria-label="Typing">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>

          {showQuick && (
            <div className="chat-quick">
              {quickReplies.map((q) => (
                <button key={q} className="chip" onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="chat-input"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message…"
              aria-label="Your message"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send">
              ↑
            </button>
          </form>

          {demo && (
            <div className="demo-flag">
              Demo mode — add an ANTHROPIC_API_KEY to power this with live AI.
            </div>
          )}
        </div>
      )}
    </>
  );
}
