import { test, expect } from "vitest";
import { samples } from "../../lib/fixtures";
import {
  change,
  empty,
  search,
  extract,
  classify,
  type State,
} from "../../lib/domain";
import { report } from "../../lib/report";
const compare = (text: string, s: State = empty()) =>
  change(
    s,
    {
      op: "compare",
      sources: [
        { name: "A", text: samples.A },
        { name: "B", text },
      ],
    },
    "pilot",
  );
test("lifecycle", async () => {
  let s = await compare(samples.B);
  expect(s.issues.map((i) => i.kind)).toEqual([
    "Contradiction",
    "Deadline discrepancy",
  ]);
  for (const i of s.issues)
    for (const c of [i.left, i.right])
      expect(
        s.docs.find((d) => d.id === c.version)!.text.slice(c.start, c.end),
      ).toBe(c.quote);
  for (const text of [samples.C, samples.D, samples.F])
    expect((await compare(text)).issues).toHaveLength(0);
  s = await compare(samples.E, s);
  for (const i of s.issues) {
    expect(i.kind).toBe("Proposed revision");
    s = await change(
      s,
      {
        op: "decide",
        id: i.id,
        status: "Resolved",
        choice: "right",
        note: "=cmd",
      },
      "pilot",
    );
  }
  s = await compare(samples.G, s);
  expect(s.issues.map((i) => i.status)).toEqual(["Reopened", "Resolved"]);
  expect(s.issues[0].history[0].right.quote).toContain("three");
  expect((await compare(samples.G, s)).rev).toBe(s.rev);
  expect(
    report(s)
      .flat()
      .some((t) => t.startsWith("=")),
  ).toBe(false);
  expect(search(s, "kitni copies")).not.toHaveLength(0);
  expect(search(s, "weather tomorrow")).toHaveLength(0);
  s = await change(s, { op: "delete", id: s.docs[0].id }, "pilot");
  expect(
    search(s, "20 december 2026").some(
      (h) => h.id === s.docs[0].id && h.line.includes("20 December"),
    ),
  ).toBe(false);
});
test("ranges, contexts, dates", () => {
  const claim = (text: string) =>
    extract({ name: "x", text, id: "x", hash: "x", version: 1 })[0];
  expect(
    classify(
      claim("at least 8 characters"),
      claim("at least 12 characters"),
      "",
    ),
  ).toBe("Policy discrepancy");
  expect(classify(claim("2-5 copies"), claim("4 copies"), "")).toBe(
    "Policy discrepancy",
  );
  expect(
    classify(claim("Fall 2026: 2 copies"), claim("Spring 2026: 3 copies"), ""),
  ).toBe("Unrelated");
  expect(claim("submit by 31 February 2026")).toBeUndefined();
});
