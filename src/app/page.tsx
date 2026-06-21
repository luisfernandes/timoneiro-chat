"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.push(`/chat/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <main className={styles.main}>
      <p className={styles.kicker}>Timoneiro Chat</p>
      <h1 className={styles.title}>A branded chat interface from any URL</h1>
      <p className={styles.subtitle}>
        Paste a customer&apos;s website. We analyze their branding — colors, fonts, logo, voice —
        and spin up a personalized, white-label chat experience that feels native to them.
      </p>

      <form className={styles.form} onSubmit={onSubmit}>
        <input
          className={styles.input}
          type="text"
          inputMode="url"
          placeholder="example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={loading}
          aria-label="Customer site URL"
        />
        <button className={styles.button} type="submit" disabled={loading || !url.trim()}>
          {loading ? "Analyzing…" : "Generate chat"}
        </button>
      </form>

      <p className={styles.error}>{error}</p>
      <p className={styles.hint}>
        Tip: try <code>stripe.com</code>, <code>notion.so</code>, or your own site.
      </p>
    </main>
  );
}
