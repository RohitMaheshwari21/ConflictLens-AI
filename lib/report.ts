import { question, type State } from "./domain";
export function report(s: State) {
  return [
    ["ConflictLens · Limited rule analysis · Verify manually"],
    [
      "Status",
      "Question",
      "Type",
      "Evidence A",
      "Evidence B",
      "Decision",
      "Author",
      "Time",
    ],
    ...s.issues.flatMap((i) =>
      [i, ...i.history].map((p) => [
        p.status,
        question(i),
        "kind" in p ? p.kind : "Decision",
        ...[p.left, p.right].map(
          (c) =>
            s.docs.find((d) => d.id === c.version)?.name +
            " " +
            c.version +
            " ¶" +
            c.paragraph +
            " @" +
            c.start +
            " " +
            c.quote,
        ),
        ...("note" in p
          ? [p.choice + " " + p.note, p.author, p.time]
          : ["", "", ""]),
      ]),
    ),
  ].map((row) =>
    row.map((s) => (/^[\s\u0000-\u001f]*[=+@-]/.test(s) ? "'" + s : s)),
  );
}
