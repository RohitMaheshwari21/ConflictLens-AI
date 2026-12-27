"use client";
import { useState } from "react";
export function Access({
  workspace,
  owner,
  account,
  canProbe,
}: {
  workspace: string;
  owner: boolean;
  account: string;
  canProbe: boolean;
}) {
  const [message, set] = useState(""),
    [pending, wait] = useState(false);
  async function request(probe: boolean, data?: FormData, capability = false) {
    wait(true);
    try {
      const resp = await fetch(probe ? "/api/sample" : "/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          probe
            ? { workspace, id: capability ? "capability" : "A" }
            : {
                workspace,
                op: "member",
                account: data?.get("member"),
                role: data?.get("role"),
              },
        ),
      });
      if (!resp.ok) throw Error();
      set(
        capability
          ? "The model returned valid tool arguments for synthetic A and B. No tools were executed."
          : probe
            ? "AI sample A · " +
              (await resp.json()).length +
              " validated claims. Cached results may be reused."
            : "Membership updated.",
      );
    } catch {
      set(
        capability
          ? "Tool check failed. No tools were executed."
          : probe
            ? "AI sample unavailable. Check the configured budget and model."
            : "Change failed. The account must sign in first.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details className="mb-5">
      <summary className="cursor-pointer">Workspace access</summary>
      <p>Your account ID · {account}</p>
      <p>Workspace ID · {workspace}</p>
      {owner && (
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void request(false, new FormData(e.currentTarget));
          }}
        >
          <input
            name="member"
            aria-label="Member account ID"
            className="border rounded px-2"
            placeholder="Member account ID"
            required
            maxLength={120}
          />
          <select name="role" aria-label="Role">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="remove">Remove access</option>
          </select>
          <button className="secondary" disabled={pending}>
            Update access
          </button>
        </form>
      )}
      {canProbe && (
        <button
          className="secondary mt-3"
          disabled={pending}
          onClick={() => request(true)}
        >
          Check model with synthetic sample A
        </button>
      )}
      {canProbe && (
        <button
          className="secondary mt-3"
          disabled={pending}
          onClick={() => request(true, undefined, true)}
        >
          Check model tool support with A and B
        </button>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
