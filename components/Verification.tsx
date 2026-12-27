"use client";
import { useState, useEffect } from "react";
type Job = {
  step: number;
  status: string;
  summary?: { findings?: number; leftClaims?: number; rightClaims?: number };
};
export function Verification({
  workspace,
  left,
  right,
}: {
  workspace: string;
  left: string;
  right: string;
}) {
  const [job, set] = useState<Job>({ status: "queued", step: 0 });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function run() {
      for (let step = 0; step < 4 && active; step++) {
        const response = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspace,
            op: "agent",
            left,
            right,
            operation: step ? "resume" : "start",
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const next = await response.json();
        if (!active) return;
        set(next);
        if (
          ["succeeded", "cancelled"].includes(next.status) ||
          (next.status === "failed" && step > 0)
        )
          return;
      }
    }
    run().catch(() => {
      if (active) set((j) => ({ ...j, status: "failed" }));
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [workspace, left, right, attempt]);
  return (
    <div className="row" role="status">
      <p>
        {job.status === "succeeded"
          ? "MCP verified " +
            job.summary?.leftClaims +
            " and " +
            job.summary?.rightClaims +
            " claims across both sources · " +
            job.summary?.findings +
            " potential issues before decisions"
          : job.status === "failed"
            ? "MCP verification paused. Your comparison is saved."
            : job.status === "cancelled"
              ? "Verification cancelled."
              : "Checking source evidence · " + job.step + "/3"}
      </p>
      {job.status === "failed" && (
        <button onClick={() => retry((n) => n + 1)}>Resume verification</button>
      )}
    </div>
  );
}
