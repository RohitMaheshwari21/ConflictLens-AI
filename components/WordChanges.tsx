"use client";
import { useMemo, useState } from "react";
import { compareWords } from "@/lib/changes";
import { TextSearch, ChevronDown } from "lucide-react";
export default function WordChanges({
  left,
  right,
}: {
  left: string;
  right: string;
}) {
  const [open, set] = useState(false);
  const parts = useMemo(
    () => (open ? compareWords(left, right) : null),
    [open, left, right],
  );
  return (
    <details
      className="wordChanges"
      onToggle={(event) => set(event.currentTarget.open)}
    >
      <summary>
        <TextSearch />
        See exact wording changes
        <ChevronDown />
      </summary>
      {open &&
        (!parts ? (
          <p>
            For long documents, open the highlighted quotes below to check the
            original wording. This view supports up to 1,000 words and
            punctuation marks per source.
          </p>
        ) : parts.every((p) => p.kind === "same") ? (
          <p>The wording matches, ignoring spaces and line breaks.</p>
        ) : (
          <>
            <p>
              <del>Removed from A</del> <ins>Added in B</ins>
            </p>
            <div className="wordRun">
              {parts.map(({ kind, text }, i) =>
                kind === "removed" ? (
                  <del key={i}>{text} </del>
                ) : kind === "added" ? (
                  <ins key={i}>{text} </ins>
                ) : (
                  text + " "
                ),
              )}
            </div>
            <small>
              This view compares the exact words and punctuation. A wording
              change may mean the same thing.
            </small>
          </>
        ))}
    </details>
  );
}
