import { expect, test } from "vitest";
import { advance } from "../../lib/server/agent";
test("resume after timeout", async () => {
  const calls: number[] = [];
  let job = await advance({ step: 0, status: "queued" }, async (i) => {
    calls.push(i);
  });
  job = await advance(job, async () => {
    throw Error("timeout");
  });
  expect(job.status).toBe("failed");
  for (let i = 0; i < 3; i++)
    job = await advance(job, async (n) => {
      calls.push(n);
    });
  expect(job.status).toBe("succeeded");
  expect(calls).toEqual([0, 1, 2]);
  expect(
    (await advance({ step: 1, status: "running" }, async () => {}, true))
      .status,
  ).toBe("cancelled");
});
