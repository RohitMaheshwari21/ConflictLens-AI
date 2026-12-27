import { copyFileSync, mkdirSync, existsSync } from "node:fs";
const src = ".local/models/multilingual/";
if (existsSync(src + "onnx/model_quantized.onnx") && !process.env.VERCEL) {
  const dest = "public/workers/models/multilingual/";
  mkdirSync(dest + "onnx", { recursive: true });
  for (const file of [
    "tokenizer.json",
    "tokenizer_config.json",
    "config.json",
    "onnx/model_quantized.onnx",
  ])
    copyFileSync(src + file, dest + file);
  for (const file of [
    "transformers.min.js",
    "ort-wasm-simd-threaded.jsep.mjs",
    "ort-wasm-simd-threaded.jsep.wasm",
  ])
    copyFileSync(
      "node_modules/@huggingface/transformers/dist/" + file,
      "public/workers/" + file,
    );
}
