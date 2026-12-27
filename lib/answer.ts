import { extract, display, type State } from "./domain";
type Hit = { id: string; line: string; paragraph: number };
export function answer(s: State, q: string, hits: Hit[]) {
  const property = /deadline|when|date|tareekh|kab|due|tarikh/i.test(q)
    ? "Deadline"
    : /copies|copy|naqal|nuskhe/i.test(q)
      ? "Copy count"
      : null;
  if (!property) return [];
  return hits
    .flatMap((h) => {
      const doc = s.docs.find((d) => d.id === h.id);
      if (!doc) return [];
      return extract(doc)
        .filter(
          (c) =>
            c.paragraph === h.paragraph &&
            c.property === property &&
            doc.text.slice(c.start, c.end) === c.quote,
        )
        .map((c) => ({
          claim: c,
          label:
            doc.name +
            " v" +
            doc.version +
            " · ¶" +
            c.paragraph +
            " — " +
            display(c),
        }));
    })
    .slice(0, 6);
}
