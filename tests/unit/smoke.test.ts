import { expect, test } from "vitest";
import { samples } from "../../lib/fixtures";
test("fixture IDs", () =>
  expect(Object.keys(samples).join("")).toBe("ABCDEFG"));
