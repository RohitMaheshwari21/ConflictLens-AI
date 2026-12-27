import { test, expect } from "vitest";
import { compareWords, difference } from "../../lib/changes";
import { fixture } from "../../lib/server/provider";
test("diff preserves repeated words, Unicode and punctuation and bounds work", () => {
  const parts = compareWords("دو دو copies!", "دو copies?")!;
  expect(parts.filter((p) => p.kind === "removed").map((p) => p.text)).toEqual([
    "دو",
    "!",
  ]);
  expect(parts.filter((p) => p.kind === "added").map((p) => p.text)).toEqual([
    "?",
  ]);
  expect(compareWords("a ".repeat(1001), "x")).toBeNull();
  expect(compareWords("a  b", "a\nb")?.every((p) => p.kind === "same")).toBe(
    true,
  );
});
test("counts and date direction match the sources", () => {
  const a = fixture("A"),
    b = fixture("B");
  expect(difference({ left: a[0], right: b[0] })).toContain("1 fewer copy");
  expect(difference({ left: b[1], right: a[1] })).toContain("2 days earlier");
  expect(difference({ left: a[1], right: b[1] })).toContain("2 days later");
});
