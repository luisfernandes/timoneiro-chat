"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { BrandProfile } from "@/lib/brand/types";
import { brandToCssVars } from "@/lib/brand/theme";
import styles from "./chat.module.css";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function ChatClient({ brand }: { brand: BrandProfile }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const conversationRef = useRef<HTMLDivElement>(null);

  const started = messages.length > 0;

  function scrollToBottom() {
    requestAnimationFrame(() => {
      const el = conversationRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setSending(true);
    scrollToBottom();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brandId: brand.id, messages: next }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "The assistant is unavailable right now.");
      }

      // Append an empty assistant message we fill as the stream arrives.
      setMessages((m) => [...m, { role: "assistant", content: "" }]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = {
            role: "assistant",
            content: copy[copy.length - 1].content + chunk,
          };
          return copy;
        });
        scrollToBottom();
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Something went wrong.",
        },
      ]);
    } finally {
      setSending(false);
      scrollToBottom();
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  const composer = (
    <div className={styles.composer}>
      <textarea
        className={styles.input}
        rows={1}
        placeholder={brand.inputPlaceholder}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={sending}
        aria-label="Message"
      />
      <button
        className={styles.send}
        onClick={() => void send()}
        disabled={sending || !input.trim()}
      >
        {sending ? "…" : "Send"}
      </button>
    </div>
  );

  return (
    <div className={styles.shell} style={brandToCssVars(brand)}>
      <header className={styles.header}>
        {brand.logoUrl ? (
          <Image
            className={styles.logo}
            src={brand.logoUrl}
            alt={`${brand.brandName} logo`}
            width={160}
            height={32}
            unoptimized
          />
        ) : null}
        <div>
          <h1 className={styles.brandName}>{brand.brandName}</h1>
          {brand.tagline ? <p className={styles.tagline}>{brand.tagline}</p> : null}
        </div>
      </header>

      {started ? (
        <div className={styles.conversation} ref={conversationRef}>
          {messages.map((m, i) => (
            <div key={i} className={`${styles.row} ${m.role === "user" ? styles.user : ""}`}>
              <div
                className={`${styles.bubble} ${m.role === "user" ? styles.user : styles.assistant}`}
              >
                {m.content || "…"}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.center}>
          <h2 className={styles.welcome}>{brand.welcomeMessage}</h2>
          {brand.tagline ? <p className={styles.welcomeSub}>{brand.tagline}</p> : null}
        </div>
      )}

      {composer}
      <p className={styles.footer}>Powered by Timoneiro Chat</p>
    </div>
  );
}
