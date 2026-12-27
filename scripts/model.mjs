import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const revision = "2c4055b12046f11709e9df2c122e59ffbdc2f900";
const dest = ".local/models/multilingual/";
await mkdir(dest + "onnx", { recursive: true });
for (const [file, digest] of Object.entries({
  "tokenizer_config.json": "",
  "config.json": "",
  "tokenizer.json":
    "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441",
  "onnx/model_quantized.onnx":
    "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc",
})) {
  const res = await fetch(
    "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/" +
      revision +
      "/" +
      file,
    { signal: AbortSignal.timeout(300000) },
  );
  if (!res.ok) throw Error(file + " failed " + res.status);
  const data = Buffer.from(await res.arrayBuffer());
  if (digest && createHash("sha256").update(data).digest("hex") !== digest)
    throw Error("Digest mismatch");
  if (file.endsWith("json")) JSON.parse(data.toString());
  await writeFile(dest + file, data);
  console.log(file, data.length);
}
await import("./browser-model.mjs");
