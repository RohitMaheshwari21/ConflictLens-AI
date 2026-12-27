export async function bounded(req: Request, max = 180000) {
  if (Number(req.headers.get("content-length")) > max) throw new RangeError();
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  let bytes = 0,
    s = "";
  const decoder = new TextDecoder("utf8", { fatal: true });
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > max) {
      await reader.cancel();
      throw new RangeError();
    }
    s += decoder.decode(value, { stream: true });
  }
  return s + decoder.decode();
}
