import { Zap } from "lucide-react";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-16">
      <header className="mb-8 flex items-center justify-between border-b border-border pb-6">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
            style={{
              background: "linear-gradient(135deg, var(--creator), var(--athlete))",
              boxShadow: "0 6px 20px -6px color-mix(in srgb, var(--creator) 60%, transparent)",
            }}
          >
            <Zap className="h-4 w-4 text-bg" fill="currentColor" />
          </span>
          <h1
            className="font-display text-xl font-extrabold tracking-tight bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(135deg, var(--text-primary), var(--text-secondary))",
            }}
          >
            TAPISH OS
          </h1>
        </div>
        <span className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-bold uppercase tracking-widest text-text-dim">
          {today}
        </span>
      </header>

      <Dashboard />

      <footer className="mt-10 border-t border-border pt-6">
        <p className="text-xs text-text-dim">
          Notion is the brain. This dashboard only reads and writes — nothing
          is duplicated here.
        </p>
      </footer>
    </main>
  );
}
