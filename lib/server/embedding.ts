import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { FeatureExtractionPipeline } from "@huggingface/transformers";

export const version =
  "Xenova/paraphrase-multilingual-MiniLM-L12-v2@2c4055b:q8:384";
let engine: Promise<FeatureExtractionPipeline> | undefined;
async function load() {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = resolve(".local/models") + "/";
  return pipeline("feature-extraction", "multilingual", {
    dtype: "q8",
    local_files_only: true,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  });
}
export async function encode(lines: string[]) {
  if (
    process.env.LOCAL_EMBEDDINGS !== "1" ||
    !existsSync(".local/models/multilingual/onnx/model_quantized.onnx") ||
    lines.length === 0
  )
    return null;
  if (lines.length > 16) throw Error("Embedding batch too large");
  try {
    const model = await (engine ??= load());
    const vectors = await model(
      lines.map((s) => s.slice(0, 512)),
      { pooling: "mean", normalize: true },
    );
    const rows = vectors.tolist() as number[][];
    if (
      rows.length !== lines.length ||
      rows.some((r) => r.length !== 384 || !r.every(Number.isFinite))
    )
      return null;
    return rows;
  } catch {
    engine = undefined;
    return null;
  }
}
