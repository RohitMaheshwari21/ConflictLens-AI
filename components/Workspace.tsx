"use client";
import WordChanges from "./WordChanges";
import { difference } from "@/lib/changes";
import Link from "next/link";
import { Logo, Reply, ProductFooter } from "./Lens";
import { useSemantic } from "./useSemantic";
import { answer } from "@/lib/answer";
import { Verification } from "./Verification";
import { Access } from "./Access";
import { signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ListChecks,
  MessageCircle,
  Columns2,
  Library,
  History,
  Moon,
  Sun,
  WandSparkles,
  FileText,
  MessageSquareText,
  Upload,
  ArrowRight,
  ShieldCheck,
  ScanSearch,
  X,
  Search,
  Trash2,
  ChevronRight,
  Copy,
  Download,
  Plus,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { samples } from "@/lib/fixtures";
import {
  change,
  empty,
  display,
  draft,
  question,
  search,
  statuses,
  type State,
  type Source,
  type Action,
  type Claim,
} from "@/lib/domain";
import { report } from "@/lib/report";
const blank: Source[] = [
  { name: "Original requirement", text: "" },
  { name: "Client message", text: "" },
];
const tabs = ["Compare", "Sources", "Decisions"];
const key = "conflictlens-v1";
export default function Workspace({
  workspace,
  role = "owner",
  restricted = false,
  account,
  browserModel,
  verification,
  practice = false,
  canProbe,
}: {
  workspace?: string;
  role?: string;
  restricted?: boolean;
  account?: string;
  browserModel?: boolean;
  verification?: boolean;
  practice?: boolean;
  canProbe?: boolean;
}) {
  const [bigText, enlarge] = useState(false);
  const [compose, setCompose] = useState(false);
  const [state, set] = useState<State>(empty),
    [inputs, update] = useState(
      practice || (restricted && role !== "viewer")
        ? [
            { ...blank[0], text: samples.A },
            { ...blank[1], text: samples.B },
          ]
        : blank,
    ),
    [tab, go] = useState(0),
    [dark, theme] = useState(false),
    [busy, wait] = useState(""),
    [error, fail] = useState(""),
    [result, show] = useState(false),
    [active, select] = useState(""),
    [filter, choose] = useState("All"),
    [q, query] = useState(""),
    [note, write] = useState(""),
    [choice, pick] = useState<"left" | "right" | "other">("other"),
    [citation, view] =
      useState<
        Pick<Claim, "version" | "start" | "end" | "paragraph" | "quote">
      >(),
    [loaded, ready] = useState(false);
  const target = useRef<HTMLHeadingElement>(null);
  const issue = state.issues.find((i) => i.id === active);
  const doc = (id: string) => state.docs.find((d) => d.id === id)!;
  const editable = role !== "viewer";
  async function api(body: object) {
    const r = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace, ...body }),
    });
    if (!r.ok)
      throw Error(
        r.status === 409
          ? "Workspace changed. Reload before retrying."
          : "Request failed. Check your access and retry.",
      );
    return r.json();
  }
  useEffect(() => {
    async function load() {
      try {
        set(
          workspace
            ? await api({ op: "read" })
            : (JSON.parse(
                localStorage.getItem(restricted ? key + "-samples" : key) ??
                  "null",
              ) ?? empty()),
        );
        ready(true);
        try {
          enlarge(localStorage.getItem("lens-type") === "big");
        } catch {}
      } catch {
        fail("Cannot open workspace. Reload to retry.");
      }
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace, restricted]);
  function field(index: number, patch: Partial<Source>) {
    update((old) => old.map((s, i) => (i === index ? { ...s, ...patch } : s)));
    show(false);
    setCompose(false);
    fail("");
  }
  async function run(cmd: Action) {
    wait("Working…");
    fail("");
    try {
      let next: State;
      if (workspace) {
        const body = { op: "apply", rev: state.rev, cmd };
        const approval =
          cmd.op === "compare"
            ? undefined
            : (await api({ ...body, op: "approve" })).approval;
        next = await api({ ...body, approval });
      } else {
        next = await change(state, cmd, "Demo user");
        localStorage.setItem(
          restricted ? key + "-samples" : key,
          JSON.stringify(next),
        );
      }
      set(next);
      select("");
      view(undefined);
      if (cmd.op === "compare") {
        show(true);
        setCompose(false);
        setTimeout(() => target.current?.focus(), 50);
      }
      if (cmd.op === "delete") {
        update(blank);
        show(false);
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Please retry.");
    } finally {
      wait("");
    }
  }
  async function upload(file: File, index: number) {
    wait("Reading file…");
    fail("");
    try {
      const src = await (await import("@/lib/import")).read(file);
      field(index, { ...src, timestamp: undefined });
      if (/\.(png|jpe?g)$/i.test(file.name))
        fail(
          "OCR may contain errors. Check the extracted text before comparing.",
        );
    } catch (e) {
      fail(
        e instanceof Error ? e.message : "Unreadable file. Try pasted text.",
      );
    } finally {
      wait("");
    }
  }
  async function download(format: string) {
    const current: State = workspace ? await api({ op: "read" }) : state;
    const rows = report(current);
    if (format === "PDF") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      pdf.setFontSize(11);
      let y = 15;
      for (const row of rows)
        for (const line of pdf.splitTextToSize(row.join("  |  "), 180)) {
          if (y > 280) {
            pdf.addPage();
            y = 15;
          }
          pdf.text(line, 14, y);
          y += 6;
        }
      pdf.save("review.pdf");
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(
          [
            rows
              .map((row) =>
                row.map((t) => '"' + t.replaceAll('"', '""') + '"').join(","),
              )
              .join("\r\n"),
          ],
          { type: "text/csv" },
        ),
      );
      a.download = "review.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    }
  }
  const issues = state.issues.filter((i) =>
    tab === 2
      ? filter === "All" ||
        (filter === "Needs review"
          ? !["Resolved", "Dismissed"].includes(i.status)
          : i.status === filter)
      : state.current.includes(i.id),
  );
  const pending = state.issues.filter(
    (i) => !["Resolved", "Dismissed"].includes(i.status),
  );
  const openItems = issues.filter((i) => pending.includes(i));
  const summaryMessage = [
    "Hi! Could you help me confirm these details before I proceed?",
    ...openItems.map(
      (i, n) =>
        n +
        1 +
        ". " +
        question(i) +
        " I found " +
        display(i.left) +
        " in " +
        doc(i.left.version).name +
        " and " +
        display(i.right) +
        " in " +
        doc(i.right.version).name +
        ".",
    ),
    "Thank you!",
  ].join("\n\n");
  const [remote, results] = useState<ReturnType<typeof search> | null>(null);
  useEffect(() => {
    let valid = true;
    const timer = setTimeout(async () => {
      const rows =
        workspace && q
          ? await api({ op: "search", query: q }).catch(() => {
              if (valid)
                fail("Search unavailable. Check your session and retry.");
              return [];
            })
          : null;
      if (valid) results(rows);
    }, 250);
    return () => {
      valid = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace, q, state.rev]);
  const [semantic, enable] = useState(false);
  const neural = useSemantic(state, q, !!browserModel && semantic && tab === 1);
  const hits = workspace
    ? (remote ?? []).filter((h) => doc(h.id))
    : (neural?.hits ?? search(state, q));
  const cited = answer(state, q, hits);
  const pair = inputs.map(
    (input) =>
      state.docs.find(
        (d) =>
          d.name === input.name &&
          d.text === input.text &&
          d.timestamp === input.timestamp,
      )?.id,
  );
  function evidence(c: Claim) {
    const d = doc(c.version);
    return (
      <button className="quote" onClick={() => view(c)}>
        <small>
          {d.name} · v{d.version} {c.page && " · p. " + c.page} · ¶{c.paragraph}
        </small>
        <strong>{display(c)}</strong>
        <span>
          “{d.text.slice(Math.max(0, c.start - 45), c.start)}
          <mark>{c.quote}</mark>
          {d.text.slice(c.end, c.end + 38)}”
        </span>
      </button>
    );
  }
  return (
    <div
      className={
        "shell" + (dark ? " dark" : "") + (bigText ? " bigWorkspace" : "")
      }
    >
      <header>
        <div className="wrap bar">
          <Logo />
          <nav>
            {[Columns2, Library, History].map((Icon, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  go(i);
                  setCompose(false);
                  choose("All");
                  fail("");
                }}
              >
                <Icon />
                {tabs[i]}
                {i === 2 &&
                  state.issues.some((f) => f.status === "Reopened") && (
                    <span className="count" aria-label="Reopened issues">
                      {
                        state.issues.filter((f) => f.status === "Reopened")
                          .length
                      }
                    </span>
                  )}
              </button>
            ))}
          </nav>
          <div className="tools">
            <span className="pill">
              <i />
              {workspace ? role : practice ? "Practice" : "Local demo"}
            </span>
            {workspace && (
              <Link className="tourLink" href="/?welcome=1">
                Guide
              </Link>
            )}
            <button aria-label="Toggle theme" onClick={() => theme(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            {workspace ? (
              <button onClick={() => void signOut({ redirectTo: "/" })}>
                Sign out
              </button>
            ) : practice ? null : (
              <Link className="tourLink" href="/?welcome=1">
                Guide
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {workspace && account && (
          <Access
            workspace={workspace}
            account={account}
            owner={role === "owner"}
            canProbe={!!canProbe && editable}
          />
        )}
        {!tab && !result && loaded && pending.length > 0 && (
          <aside className="resumeReview">
            <ListChecks />
            <span>
              <strong>
                {pending.length}{" "}
                {pending.length === 1 ? "question needs" : "questions need"}{" "}
                your attention
              </strong>
              <small>Your previous comparisons are saved.</small>
            </span>
            <button
              onClick={() => {
                go(2);
                choose("Needs review");
                setCompose(false);
              }}
            >
              Continue review <ArrowRight />
            </button>
          </aside>
        )}
        <div className="row intro">
          <div>
            <h1>
              {
                ["Compare requirements", "Source library", "Decision history"][
                  tab
                ]
              }
            </h1>
            <p>
              {
                [
                  restricted
                    ? "Read the two examples or pick others below. Select Compare sources to find differences."
                    : "Paste two instructions or upload files. We’ll show you where they disagree.",
                  "Search saved passages in English or Roman Urdu.",
                  "Review past decisions and follow up on open questions.",
                ][tab]
              }
            </p>
          </div>
          {!tab ? (
            <button
              className="secondary sample"
              onClick={() => {
                update([
                  { ...blank[0], text: samples.A },
                  { ...blank[1], text: samples.B },
                ]);
                show(false);
                fail("");
              }}
            >
              <WandSparkles />
              Load sample
            </button>
          ) : tab === 2 ? (
            <div className="flex gap-2">
              {["CSV", "PDF"].map((f) => (
                <button
                  className="secondary"
                  key={f}
                  onClick={() =>
                    download(f).catch(() =>
                      fail("Export failed. Reload and retry."),
                    )
                  }
                >
                  <Download />
                  {f}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {!tab && (
          <>
            <div className="gridpair">
              {inputs.map((s, i) => (
                <article key={i} className={"editor source" + i}>
                  <div className="row cap">
                    <h2>
                      <b>{i ? <MessageSquareText /> : <FileText />}</b>
                      {blank[i].name}
                    </h2>
                    <small>Source {i ? "B" : "A"}</small>
                  </div>
                  <textarea
                    readOnly={restricted}
                    aria-label={blank[i].name}
                    value={s.text}
                    maxLength={20000}
                    placeholder={
                      i
                        ? "Paste a later message, email, or update…"
                        : "Paste the original requirement or specification…"
                    }
                    onChange={(e) =>
                      field(i, { text: e.target.value, pages: undefined })
                    }
                  />
                  {(s.name !== blank[i].name ||
                    (s.text && state.docs.some((d) => d.name === s.name))) && (
                    <small className="px-5">
                      {s.name} ·{" "}
                      {state.docs.find(
                        (d) => d.name === s.name && d.text === s.text,
                      )
                        ? "Saved version"
                        : "Save as new version on compare"}
                    </small>
                  )}
                  {/\b(tomorrow|kal)\b/i.test(s.text) && (
                    <label className="px-5">
                      Message date{" "}
                      <input
                        type="date"
                        value={s.timestamp ?? ""}
                        onChange={(e) =>
                          field(i, { timestamp: e.target.value })
                        }
                      />
                    </label>
                  )}
                  <div className="row foot">
                    <div className="flex gap-3">
                      {!restricted && (
                        <button
                          onClick={() =>
                            document.getElementById("file" + i)?.click()
                          }
                          disabled={!!busy}
                        >
                          <Upload />
                          Upload file
                        </button>
                      )}
                      <select
                        className="picker"
                        aria-label={"Sample for " + blank[i].name}
                        value=""
                        onChange={(e) =>
                          field(i, {
                            ...blank[i],
                            text: samples[
                              e.target.value as keyof typeof samples
                            ],
                            timestamp: undefined,
                            pages: undefined,
                          })
                        }
                      >
                        <option value="" disabled>
                          Examples
                        </option>
                        {Object.keys(samples).map((id, j) => (
                          <option key={id} value={id}>
                            {id} ·{" "}
                            {
                              [
                                "Original",
                                "Message",
                                "Other group",
                                "PDF upload",
                                "Revision",
                                "Untrusted text",
                                "Four copies",
                              ][j]
                            }
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      disabled={restricted}
                      id={"file" + i}
                      type="file"
                      hidden
                      accept=".txt,.pdf,.docx,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void upload(f, i);
                        e.target.value = "";
                      }}
                    />
                    <small>{s.text.length.toLocaleString()} characters</small>
                  </div>
                </article>
              ))}
            </div>
            <div className="row controls">
              <small>
                <ShieldCheck />
                {restricted
                  ? "Fictional samples only"
                  : workspace
                    ? "Private workspace"
                    : "Local demo · Use fictional data only"}
              </small>
              <div className="flex gap-4">
                {inputs.some((s) => s.text) && (
                  <button
                    onClick={() => {
                      update(blank);
                      show(false);
                      fail("");
                    }}
                  >
                    <RotateCcw />
                    Clear
                  </button>
                )}
                <button
                  className="primary"
                  disabled={!!busy || !loaded || !editable}
                  onClick={() =>
                    inputs.every((s) => s.text.trim())
                      ? run({ op: "compare", sources: inputs })
                      : fail("Add both sources or load the sample first.")
                  }
                >
                  {busy || "Compare sources"}
                  <ArrowRight />
                </button>
              </div>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {tab === 1 ? (
          <>
            {browserModel && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={semantic}
                  onChange={(e) => enable(e.target.checked)}
                />
                Use multilingual search on this device
              </label>
            )}
            <label className="search">
              <Search />
              <input
                placeholder="Ask about your sources…"
                aria-label="Search sources"
                value={q}
                onChange={(e) => {
                  results(null);
                  fail("");
                  query(e.target.value);
                }}
              />
            </label>
            <p>
              {semantic && !neural && q.trim()
                ? "Searching with MiniLM…"
                : neural?.error
                  ? "Model unavailable · Showing keyword results"
                  : neural?.hits ||
                      (workspace &&
                        remote?.some(
                          (h) =>
                            Number((h as { semantic?: number }).semantic) > 0,
                        ))
                    ? "Hybrid search · Multilingual MiniLM and keyword matching"
                    : "Keyword and concept search · English and Roman Urdu"}
            </p>
            {q && cited.length > 0 && (
              <article>
                <h2>Answer from your sources</h2>
                <p>
                  {new Set(cited.map((c) => c.claim.value)).size > 1
                    ? "The sources give different answers. Check the decision history before acting."
                    : "These passages support the same value."}
                </p>
                {cited.map(({ claim, label }) => (
                  <button
                    className="link"
                    key={claim.version + claim.start}
                    onClick={() => view(claim)}
                  >
                    {label}
                  </button>
                ))}
              </article>
            )}
            {q && workspace && !remote && (
              <p>Waiting for authorized search results…</p>
            )}
            {q.trim() &&
              (!semantic || neural) &&
              (!workspace || remote) &&
              !hits.length && (
                <article>Insufficient evidence in these sources.</article>
              )}
            {q ? (
              hits.map((h) => (
                <article key={h.id + h.paragraph}>
                  <button
                    className="link"
                    onClick={() => {
                      const data = doc(h.id);
                      const start = data.text
                        .split("\n")
                        .slice(0, h.paragraph - 1)
                        .reduce((n, l) => n + l.length + 1, 0);
                      view({
                        version: data.id,
                        start,
                        end: start + h.line.length,
                        paragraph: h.paragraph,
                        quote: h.line,
                      });
                    }}
                  >
                    {doc(h.id).name} · v{doc(h.id).version} · ¶{h.paragraph}
                  </button>
                  {h.line}
                </article>
              ))
            ) : state.docs.length ? (
              state.docs.map((d) => (
                <article key={d.id}>
                  <div className="row">
                    <h2>
                      {d.name} · v{d.version}
                    </h2>
                    {role === "owner" && (
                      <button
                        aria-label="Delete source"
                        onClick={() =>
                          confirm(
                            "Remove this version and all issues citing it?",
                          ) && run({ op: "delete", id: d.id })
                        }
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap">{d.text}</p>
                  <div className="flex gap-4">
                    {blank.map((v, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          field(i, d);
                          go(0);
                        }}
                      >
                        <Plus />
                        Use as {i ? "B" : "A"}
                      </button>
                    ))}
                  </div>
                </article>
              ))
            ) : (
              <article>Compare two sources to save them here.</article>
            )}
          </>
        ) : (
          <section>
            <div className="row">
              <h2 ref={target} tabIndex={-1}>
                {tab ? "All findings" : "Comparison results"}{" "}
                <small className="count">
                  {tab || result ? issues.length : 0}
                </small>
              </h2>
              {tab === 2 && (
                <select
                  aria-label="Status"
                  value={filter}
                  onChange={(e) => choose(e.target.value)}
                >
                  {["All", "Needs review", ...statuses].map((t) => (
                    <option key={t} value={t}>
                      {t} (
                      {
                        state.issues.filter(
                          (i) =>
                            t === "All" ||
                            (t === "Needs review"
                              ? !["Resolved", "Dismissed"].includes(i.status)
                              : i.status === t),
                        ).length
                      }
                      )
                    </option>
                  ))}
                </select>
              )}
            </div>
            {!tab && !result ? (
              <div className="empty">
                <div className="art">
                  <FileText />
                  <FileText />
                  <ScanSearch />
                </div>
                <h3>Ready to compare</h3>
                <p>
                  Add two sources above to see possible conflicts and supporting
                  evidence.
                </p>
              </div>
            ) : (
              <>
                {workspace &&
                  verification &&
                  editable &&
                  !tab &&
                  result &&
                  pair[0] &&
                  pair[1] && (
                    <Verification
                      key={pair.join()}
                      workspace={workspace}
                      left={pair[0]}
                      right={pair[1]}
                    />
                  )}
                {!tab && state.notices.map((n, i) => <p key={i}>{n}</p>)}
                {!tab && result && (
                  <WordChanges left={inputs[0].text} right={inputs[1].text} />
                )}
                {!issues.length && (
                  <article>
                    No findings here. Rules cover limited wording. Review the
                    sources manually.
                  </article>
                )}
                {!!issues.length && (
                  <div className="reviewTools">
                    <div className="row">
                      <div>
                        <strong>
                          {openItems.length
                            ? openItems.length + " to review"
                            : "Review complete"}
                        </strong>
                        <small>
                          {issues.length - openItems.length} of {issues.length}{" "}
                          closed in this view
                        </small>
                      </div>
                      <progress
                        aria-label="Closed findings"
                        max={issues.length}
                        value={issues.length - openItems.length}
                      />
                      {!!openItems.length && (
                        <button
                          className="secondary"
                          aria-expanded={compose}
                          onClick={() => setCompose(!compose)}
                        >
                          <MessageCircle />
                          {compose ? "Hide message" : "Draft one message"}
                        </button>
                      )}
                    </div>
                    {compose && !!openItems.length && (
                      <div>
                        <p>
                          Check the wording, then copy it to your email or chat.
                          Nothing is sent automatically.
                        </p>
                        <Reply key={summaryMessage} initial={summaryMessage} />
                      </div>
                    )}
                  </div>
                )}
                {issues.map((i) => (
                  <article key={i.id}>
                    <div className="row">
                      <h2>{question(i)}</h2>
                      <small className="pill">{i.status}</small>
                    </div>
                    <p>
                      {i.left.property} · {i.kind} · {i.reason}
                    </p>
                    {difference(i) && (
                      <div className="impactLine">
                        <ListChecks />
                        {difference(i)}
                      </div>
                    )}
                    <div className="gridpair">
                      {evidence(i.left)}
                      {evidence(i.right)}
                    </div>
                    <button
                      className="link"
                      onClick={() => {
                        select(i.id);
                        write("");
                        pick("other");
                      }}
                    >
                      Review decision <ChevronRight />
                    </button>
                  </article>
                ))}
              </>
            )}
          </section>
        )}
      </main>
      <ProductFooter />
      <Dialog.Root
        open={!!issue || !!citation}
        onOpenChange={(v) => {
          if (!v) {
            if (citation) view(undefined);
            else select("");
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className={"drawer shell " + (dark ? "dark" : "")}
            aria-describedby={undefined}
          >
            <Dialog.Close className="float-right" aria-label="Close">
              <X />
            </Dialog.Close>
            {citation ? (
              <>
                <Dialog.Title>
                  {doc(citation.version).name} · ¶{citation.paragraph}
                </Dialog.Title>
                <p className="whitespace-pre-wrap">
                  {doc(citation.version).text.slice(0, citation.start)}
                  <mark
                    ref={(e) => {
                      e?.scrollIntoView({ block: "center" });
                    }}
                  >
                    {citation.quote}
                  </mark>
                  {doc(citation.version).text.slice(citation.end)}
                </p>
              </>
            ) : (
              issue && (
                <>
                  <Dialog.Title>{question(issue)}</Dialog.Title>
                  <p>
                    {issue.priority} priority · {issue.impact}
                  </p>
                  {evidence(issue.left)}
                  {evidence(issue.right)}
                  <h3>Clarification draft</h3>
                  <p>{draft(issue)}</p>
                  <button
                    className="link"
                    onClick={() => navigator.clipboard.writeText(draft(issue))}
                  >
                    <Copy />
                    Copy draft
                  </button>
                  {issue.history.map((h) => (
                    <article key={h.time}>
                      <strong>
                        {h.status} ·{" "}
                        {h.choice === "other"
                          ? "Custom"
                          : display(h[h.choice === "left" ? "left" : "right"])}
                      </strong>
                      <p>{h.note}</p>
                      <button className="link" onClick={() => view(h.left)}>
                        Earlier evidence A
                      </button>
                      <button className="link" onClick={() => view(h.right)}>
                        Earlier evidence B
                      </button>
                      <small>
                        {h.author} · {new Date(h.time).toLocaleString()}
                      </small>
                    </article>
                  ))}
                  {editable && (
                    <>
                      <h3>Record a decision</h3>
                      <select
                        aria-label="Accepted instruction"
                        value={choice}
                        onChange={(e) => pick(e.target.value as typeof choice)}
                      >
                        <option value="other">Custom decision</option>
                        <option value="left">Use {display(issue.left)}</option>
                        <option value="right">
                          Use {display(issue.right)}
                        </option>
                      </select>
                      <textarea
                        placeholder="Decision or rationale (required)"
                        aria-label="Decision or rationale"
                        value={note}
                        onChange={(e) => write(e.target.value)}
                      />
                      {error && <p role="alert">{error}</p>}
                      <div className="flex flex-wrap gap-3">
                        {(
                          ["Resolved", "Under review", "Dismissed"] as const
                        ).map((status, i) => (
                          <button
                            key={status}
                            disabled={!note.trim() || !!busy}
                            className={i ? "secondary" : "primary"}
                            onClick={() =>
                              run({
                                op: "decide",
                                id: issue.id,
                                status,
                                choice,
                                note,
                              })
                            }
                          >
                            {!i && <CheckCircle2 />}
                            {["Resolve", "Under review", "Dismiss"][i]}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
