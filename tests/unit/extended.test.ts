import { test, expect } from "vitest";
import { probeTools } from "../../lib/server/provider";
import { answer } from "../../lib/answer";
import { change, empty, search } from "../../lib/domain";
import { samples } from "../../lib/fixtures";
test("synthetic tool probe validates a single harmless call, never runs it", async () => {
  const evidence = {
    countA: "three",
    countB: "2",
    dateA: "20 December 2026",
    dateB: "22 December 2026",
  };
  const response =
    (name: string, values = evidence) =>
    async () =>
      Response.json({
        choices: [
          {
            message: {
              tool_calls: [
                { function: { name, arguments: JSON.stringify(values) } },
              ],
            },
          },
        ],
      });
  expect((await probeTools(response("flag_discrepancies"))).evidence).toEqual(
    evidence,
  );
  await expect(probeTools(response("resolve_conflict"))).rejects.toThrow();
  await expect(
    probeTools(response("flag_discrepancies", { ...evidence, countA: "5" })),
  ).rejects.toThrow();
});
test("bilingual answers preserve distinct source offsets", async () => {
  const s = await change(
    empty(),
    {
      op: "compare",
      sources: [
        { name: "A", text: samples.A },
        { name: "B", text: samples.B },
      ],
    },
    "pilot",
  );
  for (const query of ["kitni copies", "submission deadline"]) {
    const answers = answer(s, query, search(s, query));
    expect(new Set(answers.map((a) => a.claim.value)).size).toBe(2);
    for (const { claim: c } of answers)
      expect(
        s.docs.find((d) => d.id === c.version)?.text.slice(c.start, c.end),
      ).toBe(c.quote);
  }
  expect(answer(s, "weather", search(s, "weather"))).toEqual([]);
});
