// Dedicated, offline worker. Only same-origin static assets are loaded.
import { env, pipeline } from "./workers/transformers.min.js";
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.useBrowserCache = false;
env.localModelPath = location.origin + "/workers/models/";
env.backends.onnx.wasm.wasmPaths = location.origin + "/workers/";
env.backends.onnx.wasm.numThreads = 1;
let current = 0,
  model,
  cache = new Map();
async function rank({ data: { rows, query, seq } }) {
  current = seq;
  try {
    model ??= pipeline("feature-extraction", "multilingual", {
      dtype: "q8",
      local_files_only: true,
      device: "wasm",
    });
    const encode = await model;
    if (current !== seq) return;
    const embed = async (texts) =>
      (
        await encode(
          texts.map((t) => t.slice(0, 512)),
          { pooling: "mean", normalize: true },
        )
      ).tolist();
    const [q] = await embed([query]);
    const kept = new Map();
    for (let i = 0; i < rows.length; i += 6) {
      if (current !== seq) return;
      const missing = rows.slice(i, i + 6).filter((r) => !cache.has(r.line));
      if (missing.length) {
        const vectors = await embed(missing.map((r) => r.line));
        if (current !== seq) return;
        missing.forEach((r, j) => cache.set(r.line, vectors[j]));
      }
      for (const r of rows.slice(i, i + 6)) {
        const v = cache.get(r.line);
        kept.set(r.line, v);
        r.semantic = q.reduce((sum, n, j) => sum + n * v[j], 0);
        r.score += r.semantic;
      }
    }
    if (current === seq) {
      cache = kept;
      self.postMessage({
        seq,
        hits: rows
          .filter((r) => r.semantic >= 0.44 || r.lexical)
          .sort((a, b) => b.score - a.score)
          .slice(0, 10),
      });
    }
  } catch {
    self.postMessage({ seq, error: true });
  }
}
self.onmessage = rank;
