"use client";

import { useState } from "react";
import { Inbox, Loader2, Sparkles } from "lucide-react";
import { Eyebrow } from "./MissionCard";
import { apiPath } from "@/lib/utils";

export function QuickCapture() {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim() || submitting) return;
    setSubmitting(true);
    try {
      await fetch(apiPath("/api/inbox"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: value.trim() }),
      });
      setValue("");
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <Eyebrow>quick capture</Eyebrow>
      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
        <Inbox className="h-4 w-4 shrink-0 text-text-dim" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Drop an idea, link, or thought…"
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-surface-2 px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:border-border-bright focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !value.trim()}
          className="flex shrink-0 items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-bg transition-transform active:scale-95 disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, var(--creator), var(--athlete))" }}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : justSaved ? (
            <>
              <Sparkles className="h-4 w-4" /> saved
            </>
          ) : (
            "save"
          )}
        </button>
      </form>
    </div>
  );
}
