// Small bilingual concept vocabulary. No network or neural model required.
export const model = "concepts-en-ur-v1:384";
const groups = [
  "deadline deadlines date dates due tareekh tarikh kab tak submit submission jama",
  "copies copy naqal copiesyan photocopies nuskhe nakal",
  "printed hard paper physical print chapi",
  "digital online upload electronic",
  "file pdf document report",
  "fee fees payment paisay raqam cost price",
  "password passcode pin",
  "maximum most zyada",
  "minimum least kam",
  "one aik ek 1",
  "two do 2",
  "three teen 3",
  "four char chaar 4",
  "five paanch 5",
  "team group section",
  "assignment homework kaam",
  "extension extend mohlat",
].map((g) => g.split(" "));
export function vectorize(text: string) {
  const vector = Array<number>(384).fill(0);
  for (const token of text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []) {
    const index = groups.findIndex((group) => group.includes(token));
    if (index >= 0) vector[index] = 1;
  }
  return vector.some(Boolean) ? vector : null;
}
export function similarity(a: number[] | null, b: number[] | null) {
  if (!a || !b) return 0;
  const dot = (x: number[], y: number[]) =>
    x.reduce((n, v, i) => n + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}
