import type { Finding } from "./domain";

export function difference(i: Pick<Finding, "left" | "right">) {
  const { left: a, right: b } = i;
  if (a.unit !== b.unit || a.property !== b.property) return "";
  if (a.unit === "date") {
    const gap = (Date.parse(b.value) - Date.parse(a.value)) / 86400000;
    if (!Number.isInteger(gap) || gap === 0) return "";
    return (
      "The second date is " +
      Math.abs(gap) +
      " day" +
      (Math.abs(gap) === 1 ? "" : "s") +
      (gap < 0 ? " earlier." : " later.")
    );
  }
  if (a.operator === "=" && b.operator === "=" && a.property === "Copy count") {
    const n = Number(b.value) - Number(a.value);
    if (!Number.isSafeInteger(n) || !n) return "";
    return (
      "The second source asks for " +
      Math.abs(n) +
      (n < 0 ? " fewer" : " more") +
      (Math.abs(n) === 1 ? " copy." : " copies.")
    );
  }
  return "";
}
// Keep the comparison matrix bounded even for very long PDFs.
export function compareWords(a: string, b: string) {
  const tokens = (s: string) => s.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
  const left = tokens(a),
    right = tokens(b);
  if (left.length > 1000 || right.length > 1000) return null;
  const dp = Array.from(
    { length: left.length + 1 },
    () => new Uint16Array(right.length + 1),
  );
  for (let i = left.length - 1; i >= 0; i--)
    for (let j = right.length - 1; j >= 0; j--)
      dp[i][j] =
        left[i] === right[j]
          ? 1 + dp[i + 1][j + 1]
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const parts: { kind: "same" | "added" | "removed"; text: string }[] = [];
  let i = 0,
    j = 0;
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      parts.push({ kind: "same", text: left[i++] });
      j++;
    } else if (
      j === right.length ||
      (i < left.length && dp[i + 1][j] >= dp[i][j + 1])
    ) {
      parts.push({ kind: "removed", text: left[i++] });
    } else parts.push({ kind: "added", text: right[j++] });
  }
  return parts;
}
