import { useEffect, useRef, useState } from "react";
import { search, type State } from "@/lib/domain";

export function useSemantic(state: State, query: string, enabled: boolean) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [response, set] = useState<{
    query: string;
    rev: number;
    hits?: ReturnType<typeof search>;
    error?: boolean;
  }>();
  useEffect(() => {
    if (!enabled) return;
    const w = new Worker("/semantic-worker.mjs", { type: "module" });
    worker.current = w;
    return () => {
      w.terminate();
      worker.current = null;
    };
  }, [enabled, state.rev]);
  useEffect(() => {
    const w = worker.current;
    if (!w || !query.trim()) return;
    const id = ++seq.current;
    let active = true;
    const failed = () => {
      if (active) set({ query, rev: state.rev, error: true });
    };
    w.onerror = failed;
    const timer = setTimeout(() => {
      const exact = search(state, query);
      const rows = state.docs
        .slice()
        .reverse()
        .flatMap((d) =>
          d.text
            .split("\n")
            .map((line, i) => ({
              line,
              id: d.id,
              paragraph: i + 1,
              score: 0,
              lexical: false,
            })),
        )
        .filter((r) => r.line.trim())
        .slice(0, 48);
      for (const h of exact) {
        const match = rows.find(
          (r) => r.id === h.id && r.paragraph === h.paragraph,
        );
        if (match) {
          match.lexical = true;
          match.score = h.score;
        } else rows.push({ ...h, lexical: true });
      }
      w.postMessage({ rows, query, seq: id });
    }, 350);
    const timeout = setTimeout(() => {
      if (active && w.onmessage) failed();
    }, 60000);
    w.onmessage = ({ data }) => {
      if (active && data.seq === id) {
        clearTimeout(timeout);
        set({ ...data, query, rev: state.rev });
      }
    };
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
    };
  }, [state, query, enabled]);
  return enabled && response?.query === query && response.rev === state.rev
    ? response
    : null;
}
