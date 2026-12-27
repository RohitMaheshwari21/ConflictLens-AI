import { source } from "./domain";
export async function read(file: File) {
  if (file.size > 5 * 1024 * 1024 || !file.size)
    throw Error("Choose a nonempty file up to 5 MB.");
  const data = await file.arrayBuffer(),
    magic = new Uint8Array(data);
  let text = "",
    pages: number[] | undefined;
  try {
    if (/\.txt$/i.test(file.name))
      text = new TextDecoder("utf8", { fatal: true }).decode(data);
    else if (
      /\.pdf$/i.test(file.name) &&
      new TextDecoder().decode(magic.slice(0, 5)) === "%PDF-"
    ) {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = "/workers/pdf.worker.min.mjs";
      const task = pdf.getDocument({
        data,
        isEvalSupported: false,
      } as Parameters<typeof pdf.getDocument>[0]);
      const doc = await task.promise;
      pages = [];
      try {
        if (doc.numPages > 10) throw Error();
        for (let i = 1; i <= doc.numPages; i++) {
          pages.push(text.length);
          const items = (await (await doc.getPage(i)).getTextContent()).items;
          text +=
            items
              .map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : " ") : ""))
              .join("") + "\n";
        }
      } finally {
        await task.destroy();
      }
    } else if (
      /\.docx$/i.test(file.name) &&
      magic[0] === 80 &&
      magic[1] === 75
    ) {
      const zip = await (await import("jszip")).default.loadAsync(data);
      if (
        !zip.file("word/document.xml") ||
        Object.keys(zip.files).length > 500 ||
        Object.values(zip.files).reduce(
          (n, f) =>
            n +
            ((f as unknown as { _data?: { uncompressedSize?: number } })._data
              ?.uncompressedSize ?? 0),
          0,
        ) > 25000000
      )
        throw Error();
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ arrayBuffer: data })).value;
    } else if (
      /\.(png|jpe?g)$/i.test(file.name) &&
      (magic[0] === 137 || magic[0] === 255)
    ) {
      const img = await createImageBitmap(file);
      const pixels = img.width * img.height;
      img.close();
      if (pixels > 16000000) throw Error();
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        workerPath: "/workers/worker.min.js",
        langPath: location.origin + "/workers",
        corePath: location.origin + "/workers/tesseract-core-lstm.wasm.js",
      });
      try {
        text = (await worker.recognize(file)).data.text;
      } finally {
        await worker.terminate();
      }
    }
    return source.parse({ name: file.name, text, pages });
  } catch {
    throw Error(
      "Unsupported, protected or unreadable file. Use TXT, DOCX, a text PDF (10 pages), PNG or JPEG up to 20,000 extracted characters.",
    );
  }
}
