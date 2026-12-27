import "./browser-model.mjs";
import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/workers", { recursive: true });
for (const path of [
  "pdfjs-dist/build/pdf.worker.min.mjs",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
])
  copyFileSync(
    "node_modules/" + path,
    "public/workers/" + path.split("/").pop(),
  );
