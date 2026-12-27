import { test, expect, vi } from "vitest";
import { fixture, verify, infer, limits } from "../../lib/server/provider";
test("provider validates data", () => {
  expect(fixture("F")).toEqual([]);
  expect(fixture("A")).toHaveLength(2);
  const claims = fixture("B").map(({ property, value, quote }) => ({
    property,
    value,
    quote,
  }));
  expect(verify("B", JSON.stringify({ claims }))).toHaveLength(2);
  claims[0].quote = "fiction";
  expect(() => verify("B", JSON.stringify({ claims }))).toThrow();
  expect(() => verify("A", "not json")).toThrow();
});
test("fail closed", async () => {
  await expect(
    infer("A", async () => {
      throw new DOMException("timeout", "TimeoutError");
    }),
  ).rejects.toThrow();
  await expect(
    infer("A", async () => new Response(null, { status: 429 })),
  ).rejects.toThrow();
  vi.stubEnv("MAX_DAILY_ANALYSES", "10");
  vi.stubEnv("MAX_DAILY_AI_TOKENS", "3000");
  expect(() => limits(3, 3, 0)).toThrow();
  expect(() => limits(0, 10, 0)).toThrow();
  expect(() => limits(1, 1, 2048)).toThrow();
  vi.unstubAllEnvs();
});
test("Groq isolates credentials and accepts only fictional A/B", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "mock-groq");
  vi.stubEnv("NVIDIA_API_KEY", "mock-other");
  try {
    const claims = fixture("A").map(({ property, value, quote }) => ({
      property,
      value,
      quote,
    }));
    const send = vi.fn(
      async (url: string | URL | Request, init?: RequestInit) => {
        expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
        expect(new Headers(init?.headers).get("authorization")).toBe(
          "Bearer mock-groq",
        );
        expect(init?.redirect).toBe("error");
        return Response.json({
          choices: [{ message: { content: JSON.stringify({ claims }) } }],
        });
      },
    );
    await expect(infer("A", send)).resolves.toHaveLength(2);
    await expect(infer("C", send)).rejects.toThrow();
    vi.stubEnv("AI_PROVIDER", "unknown");
    await expect(infer("A", send)).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
  }
});
test("Groq requests a single required tool and rejects failed calls", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "mock");
  try {
    const { probeTools } = await import("../../lib/server/provider");
    const send = vi.fn(
      async (_url: string | URL | Request, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body));
        expect(body.tool_choice).toBe("required");
        expect(body.parallel_tool_calls).toBe(false);
        expect(body.tools).toHaveLength(1);
        return Response.json(
          { error: { code: "tool_use_failed" } },
          { status: 400 },
        );
      },
    );
    await expect(probeTools(send)).rejects.toThrow("Tool probe unavailable");
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
  }
});
