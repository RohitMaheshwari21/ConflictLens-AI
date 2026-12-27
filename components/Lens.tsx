"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
export function Logo() {
  return (
    <span className="lensLogo">
      <svg
        width="38"
        height="38"
        viewBox="0 0 42 42"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="24" height="30" rx="7" fill="#315af3" />
        <rect
          x="13"
          y="9"
          width="24"
          height="29"
          rx="7"
          fill="#77c9ff"
          stroke="white"
          strokeWidth="2.4"
        />
        <path d="M13 17a8 8 0 0 1 8-8h5v17a7 7 0 0 1-7 7h-6Z" fill="#203ac8" />
        <path
          d="M8 12h10m-10 6h10m2 6h10m-10 5h7"
          stroke="white"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </svg>
      ConflictLens<span>AI</span>
    </span>
  );
}
export function CopyText({
  text,
  label = "Copy message",
}: {
  text: string;
  label?: string;
}) {
  const [status, set] = useState("");

  return (
    <>
      <button
        type="button"
        className="blueBtn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
          } catch {
            set("Select the text and copy it manually.");
          }
        }}
      >
        {status === "Copied" ? <Check /> : <Copy />}
        {status === "Copied" ? "Copied" : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
      {status.length > 8 && <small>{status}</small>}
    </>
  );
}
export function Reply({ initial }: { initial: string }) {
  const [text, edit] = useState(initial);
  return (
    <>
      <textarea
        aria-label="Clarification message"
        value={text}
        onChange={(e) => edit(e.target.value)}
        rows={5}
      />
      <CopyText key={text} text={text} />
    </>
  );
}

export function ProductFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className={children ? "frame productFooter" : "wrap productFooter"}>
      <div className="productCredit">
        <Logo />
        <span>
          Created by <strong>Rohit Maheshwari</strong>
        </span>
      </div>
      {children}
      <div className="copyright">
        © 2026 ConflictLens AI. All rights reserved.
      </div>
    </footer>
  );
}
