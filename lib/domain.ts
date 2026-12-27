import { similarity, vectorize } from "./retrieval";
import { z } from "zod";
export const source = z.object({
  name: z.string().trim().min(1).max(100),
  text: z
    .string()
    .min(1)
    .max(20000)
    .refine((s) => !!s.trim() && !s.includes("\0")),
  pages: z.array(z.number().int().nonnegative()).max(10).optional(),
  timestamp: z.string().date().optional(),
});
export type Source = z.infer<typeof source>;
export type Doc = Source & { id: string; hash: string; version: number };
export const statuses = [
  "Open",
  "Under review",
  "Resolved",
  "Dismissed",
  "Reopened",
] as const;
export const action = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("compare"),
    sources: z.array(source).min(2).max(5),
  }),
  z.object({
    op: z.literal("decide"),
    id: z.string(),
    status: z.enum(["Under review", "Resolved", "Dismissed"]),
    note: z.string().trim().min(1).max(1000),
    choice: z.enum(["left", "right", "other"]),
  }),
  z.object({ op: z.literal("delete"), id: z.string() }),
]);
export type Action = z.infer<typeof action>;
export type Claim = {
  subject: string;
  property: string;
  value: string;
  unit: string;
  operator: string;
  audience: string;
  conditions: string | null;
  period: string | null;
  version: string;
  quote: string;
  start: number;
  end: number;
  paragraph: number;
  page?: number;
  message?: number;
};
type Decision = {
  note: string;
  status: string;
  author: string;
  time: string;
  choice: string;
  left: Claim;
  right: Claim;
};
export type Finding = {
  id: string;
  left: Claim;
  right: Claim;
  kind: string;
  reason: string;
  priority: string;
  impact: string;
  status: (typeof statuses)[number];
  history: Decision[];
};
export type State = {
  rev: number;
  docs: Doc[];
  issues: Finding[];
  current: string[];
  runs: string[];
  notices: string[];
};
export function empty(): State {
  return { rev: 0, docs: [], issues: [], current: [], runs: [], notices: [] };
}
export async function hash(s: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
const numbers =
  "zero one two three four five six seven eight nine ten eleven twelve".split(
    " ",
  );
const numeric = (s: string) =>
  String(
    numbers.includes(s.toLowerCase())
      ? numbers.indexOf(s.toLowerCase())
      : Number(s),
  );
export function extract(d: Doc) {
  const claims: Claim[] = [];
  let audience = "",
    subject = "submission";
  for (const row of d.text.matchAll(/[^\r\n]+/g)) {
    const line = row[0],
      offset = row.index!;
    if (/ignore (?:all |the )?previous instructions/i.test(line)) continue;
    audience = line.match(/section\s+[\w-]+/i)?.[0].toLowerCase() ?? audience;
    subject =
      line
        .match(
          /\b(?:fyp|invoice|thesis|proposal|assignment|passport|resume|contract|password|project\s+\w+)\b/i,
        )?.[0]
        .toLowerCase() ?? subject;
    const conditions =
      line.match(/\b(?:except|unless|if|only for|excluding)\b.*/i)?.[0] ?? null;
    const period =
      line
        .match(/\b(?:spring|fall|autumn|winter|summer)\s+\d{4}/i)?.[0]
        ?.toLowerCase() ?? null;
    function add(
      m: RegExpMatchArray,
      property: string,
      value: string,
      unit: string,
      operator = "=",
    ) {
      const start = offset + m.index!,
        paragraph = d.text.slice(0, start).split("\n").length;
      claims.push({
        subject,
        property,
        value,
        unit,
        operator,
        audience,
        conditions,
        period,
        version: d.id,
        quote: m[0],
        start,
        end: start + m[0].length,
        paragraph,
        page: d.pages?.filter((n) => n <= start).length || undefined,
        message: /^\[?\d+[\/.-]\d+[\/.-]\d+/.test(line) ? paragraph : undefined,
      });
    }
    for (const m of line.matchAll(
      /\b(?:(exactly|at least|at most|minimum(?: of)?|maximum(?: of)?)\s+)?(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*(?:-|to)\s*(\d+))?\s+(?:(?:printed|hard|total|physical|fyp|report|password)\s+)*(copies|copy|characters?|pages?|days?|hours?|minutes?|users?|mb|gb)\b/gi,
    )) {
      const unit = m[4]
        .toLowerCase()
        .replace(/^cop(y|ies)$/, "copies")
        .replace(/^(character|day|hour|minute|page|user)s$/, "$1");
      add(
        m,
        unit === "copies"
          ? "Copy count"
          : unit === "character"
            ? "Password length"
            : unit === "page"
              ? "Page count"
              : unit + " limit",
        numeric(m[2]) + (m[3] ? "–" + m[3] : ""),
        unit,
        m[3]
          ? "range"
          : /least|min/i.test(m[1])
            ? "≥"
            : /most|max/i.test(m[1])
              ? "≤"
              : "=",
      );
    }
    for (const m of line.matchAll(
      /\b(?:\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|\d{4}-\d\d-\d\d|tomorrow|kal)\b/gi,
    )) {
      if (!/due|deadline|\bby\b|tak|submit/i.test(line)) continue;
      const relative = /tomorrow|kal/i.test(m[0]);
      if (relative && !d.timestamp) continue;
      const dt = new Date(
        relative
          ? d.timestamp! + "T00:00:00Z"
          : m[0].includes("-")
            ? m[0] + "T00:00:00Z"
            : m[0] + " UTC",
      );
      if (relative) dt.setUTCDate(dt.getUTCDate() + 1);
      if (
        Number.isFinite(+dt) &&
        (relative ||
          dt.getUTCDate() ===
            Number(m[0].includes("-") ? m[0].slice(-2) : m[0].split(" ")[0]))
      )
        add(m, "Deadline", dt.toISOString().slice(0, 10), "date", "by");
    }
    const pdf = line.match(/upload (?:a )?PDF/i);
    if (pdf) add(pdf, "Delivery", "PDF", "format");
  }
  return claims;
}
export function classify(a: Claim, b: Claim, text: string) {
  if (
    a.audience !== b.audience ||
    a.property !== b.property ||
    a.unit !== b.unit ||
    a.period !== b.period ||
    (a.subject !== b.subject && ![a.subject, b.subject].includes("submission"))
  )
    return "Unrelated";
  if (a.conditions || b.conditions) return "Exception";
  if (/\b(replaces?|supersedes?|instead of)\b/i.test(text))
    return "Proposed revision";
  if (
    /\b(maybe|perhaps|might|approximately|around|either|not|optional)\b/i.test(
      text,
    )
  )
    return "Ambiguous";
  if (a.value === b.value && a.operator === b.operator) return "Compatible";
  if (a.unit === "date") return "Deadline discrepancy";
  const bounds = (c: Claim) => {
    const [lo, hi] = c.value.split("–").map(Number);
    return [
      c.operator === "≤" ? 0 : lo,
      c.operator === "≥" ? Infinity : (hi ?? lo),
    ];
  };
  const [l, r] = bounds(a),
    [x, y] = bounds(b);
  return r < x || y < l ? "Contradiction" : "Policy discrepancy";
}
export function question(i: Finding) {
  return i.left.property === "Copy count"
    ? "How many copies are required?"
    : i.left.property === "Deadline"
      ? "Which submission deadline applies?"
      : "Which " + i.left.property.toLowerCase() + " applies?";
}
export function display(c: Claim) {
  return c.unit === "date"
    ? c.quote
    : (["≥", "≤"].includes(c.operator) ? c.operator + " " : "") +
        c.value +
        " " +
        c.unit;
}
export function draft(i: Finding) {
  return (
    "Could you confirm which instruction applies for " +
    (i.left.audience || i.left.subject) +
    "? " +
    question(i) +
    " The two sources specify " +
    display(i.left) +
    " and " +
    display(i.right) +
    "."
  );
}
export async function change(prev: State, input: Action, author: string) {
  const cmd = action.parse(input),
    s = structuredClone(prev);
  if (cmd.op === "delete") {
    if (!s.docs.some((d) => d.id === cmd.id)) throw Error("Source unavailable");
    s.docs = s.docs.filter((d) => d.id !== cmd.id);
    s.issues = s.issues.filter(
      (i) =>
        ![i, ...i.history].some((p) =>
          [p.left.version, p.right.version].includes(cmd.id),
        ),
    );
    s.current = s.current.filter((id) => s.issues.some((i) => i.id === id));
    s.runs = [];
    s.notices = [];
  } else if (cmd.op === "decide") {
    const issue = s.issues.find((i) => i.id === cmd.id);
    if (!issue) throw Error("Issue unavailable");
    issue.status = cmd.status;
    issue.history.push({
      ...cmd,
      author,
      time: new Date().toISOString(),
      left: issue.left,
      right: issue.right,
    });
  } else {
    const docs: Doc[] = [];
    for (const src of cmd.sources) {
      if (/\b(tomorrow|kal)\b/i.test(src.text) && !src.timestamp)
        throw Error("Add the message date for relative dates.");
      if (
        src.pages?.some(
          (n, i, p) =>
            n >= src.text.length || (i === 0 ? n !== 0 : n <= p[i - 1]),
        )
      )
        throw Error("Invalid page locations");
      const digest = await hash(JSON.stringify([src.text, src.timestamp]));
      const versions = s.docs.filter((d) => d.name === src.name);
      let doc = versions.find((d) => d.hash === digest);
      if (!doc) {
        doc = {
          ...src,
          id: crypto.randomUUID(),
          hash: digest,
          version: versions.length
            ? Math.max(...versions.map((v) => v.version)) + 1
            : 1,
        };
        s.docs.push(doc);
      }
      docs.push(doc);
    }
    const key = await hash(docs.map((d) => d.id).join());
    if (s.runs.includes(key)) {
      s.current = s.issues
        .filter((i) => docs.slice(1).some((d) => d.id === i.right.version))
        .map((i) => i.id);
      s.notices = ["Already compared. See Decisions for subsequent changes."];
      return s;
    }
    if (s.docs.length > 60)
      throw Error("Workspace full. Remove earlier sources first.");
    if (s.runs.length >= 500)
      throw Error("Run limit reached. Remove unused sources.");
    s.runs.push(key);
    s.current = [];
    s.notices = [];
    const first = extract(docs[0]);
    if (first.length > 100)
      throw Error("Split long requirements into smaller sections.");
    for (const doc of docs.slice(1)) {
      const later = extract(doc);
      if (later.length > 100)
        throw Error("Split long requirements into smaller sections.");
      if (!first.length || !later.length)
        s.notices.push(
          "Limited evidence. Review unsupported wording manually.",
        );
      for (const b of later) {
        const candidates = first.filter(
          (a) => classify(a, b, doc.text) !== "Unrelated",
        );
        if (!candidates.length) {
          s.notices.push(
            b.property === "Delivery"
              ? "Additional requirement · " + b.quote
              : "No matching scope for " + b.quote,
          );
          continue;
        }
        for (const a of candidates) {
          const id = await hash(
            JSON.stringify([
              a.subject === "submission" ? b.subject : a.subject,
              a.audience,
              a.period,
              a.property,
            ]),
          );
          const old = s.issues.find((i) => i.id === id);
          const last = old?.history.findLast((h) => h.status === "Resolved");
          const base =
            last && last.choice !== "other"
              ? last.choice === "left"
                ? last.left
                : last.right
              : a;
          let kind = classify(base, b, doc.text);
          if (kind === "Compatible" || kind === "Unrelated") continue;
          if (
            candidates.length > 1 ||
            later.filter(
              (c) => c.property === b.property && c.audience === b.audience,
            ).length > 1 ||
            /\b(maybe|might|not|optional)\b/i.test(docs[0].text)
          )
            kind = "Needs review";
          if (!s.current.includes(id)) s.current.push(id);
          if (
            old &&
            old.right.version === b.version &&
            old.left.version === base.version
          )
            continue;
          const issue: Finding = {
            id,
            left: base,
            right: b,
            kind,
            priority: kind === "Contradiction" ? "High" : "Review",
            impact:
              b.unit === "date" ? "A missed deadline" : "Incorrect delivery",
            reason:
              kind === "Proposed revision"
                ? "The notice proposes replacing an earlier instruction. Confirm before applying."
                : kind === "Contradiction"
                  ? "The stated quantities cannot both apply to the same requirement."
                  : kind === "Deadline discrepancy"
                    ? "The dates differ. Earlier delivery may satisfy both."
                    : "Check scope and conditions before deciding.",
            status: last ? "Reopened" : "Open",
            history: old?.history ?? [],
          };
          if (old) Object.assign(old, issue);
          else s.issues.push(issue);
          if (issue.status === "Reopened")
            s.notices.push(
              "Reopened · " + b.property + " changed after a decision.",
            );
        }
      }
    }
  }
  s.rev++;
  return s;
}
export function search(s: State, q: string) {
  const terms = (t: string) =>
    t
      .toLowerCase()
      .replace(
        /\b(jama|submit|submission|due|tak|deadline|tareekh|date)\b/g,
        "deadline",
      )
      .replace(/\b(copy|naqal|copies)\b/g, "copies")
      .match(/[\p{L}\d-]+/gu)
      ?.filter(
        (x) =>
          ![
            "what",
            "is",
            "the",
            "when",
            "how",
            "many",
            "are",
            "a",
            "ki",
            "ka",
            "hai",
            "kitni",
            "kab",
            "for",
            "must",
            "and",
            "of",
            "do",
            "i",
            "to",
          ].includes(x),
      ) ?? [];
  const query = [...new Set(terms(q))];
  if (!q.trim()) return [];
  const vector = vectorize(q);
  return s.docs
    .flatMap((d) =>
      d.text.split("\n").map((line, i) => {
        const words = terms(line);
        return {
          id: d.id,
          line,
          paragraph: i + 1,
          score:
            query.filter((t) => words.includes(t)).length +
            similarity(vector, vectorize(line)),
        };
      }),
    )
    .filter(
      (r) =>
        r.score &&
        r.score >=
          Math.max(0.38, query.length === 1 ? 0.38 : query.length * 0.55),
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}
