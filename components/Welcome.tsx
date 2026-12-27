"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  CircleHelp,
  FileText,
  MessageCircle,
  MessageSquareText,
  ScanSearch,
  X,
  TriangleAlert,
  LockKeyhole,
  Play,
  ZoomIn,
  Send,
  BookOpen,
  Sparkles,
} from "lucide-react";
import Workspace from "./Workspace";

import { Logo, Reply, ProductFooter } from "./Lens";
const examples = [
  {
    name: "Deadline",
    a: "Project brief",
    b: "Team message",
    x: "Please send the final report by ",
    y: "We need the final report by ",
    left: "Friday",
    right: "Wednesday",
    end: ".",
    label: "Different deadlines",
    question:
      "Hi! The project brief says Friday, but the team message says Wednesday. Which day should I send the final report?",
  },
  {
    name: "Quantity",
    a: "School notice",
    b: "Class chat",
    x: "Bring ",
    y: "Please bring ",
    left: "3 copies",
    right: "2 copies",
    end: " of your project.",
    label: "Different quantities",
    question:
      "Hi! The school notice asks for 3 copies and our class chat says 2. How many copies should I bring?",
  },
  {
    name: "Location",
    a: "Event invitation",
    b: "Group message",
    x: "The workshop is in ",
    y: "Join us in ",
    left: "Room 12",
    right: "Room 21",
    end: ".",
    label: "Different locations",
    question:
      "Hi! The invitation says Room 12, but the group message says Room 21. Where should we meet for the workshop?",
  },
];
const steps = [
  [
    "Choose two sources",
    "Start with a pair of sample instructions, like a project brief and a later message.",
  ],
  [
    "See what changed",
    "Compare the highlighted words side by side. Open a quote to check the surrounding text.",
  ],
  [
    "Decide what to do",
    "Ask for clarification or record the confirmed answer. Check Decisions when you come back.",
  ],
];
const faq = [
  [
    "Do I need an account?",
    "No. Try the example workspace without signing in. Your practice decisions stay in this browser. Sign in with Google to save reviews in your personal workspace.",
  ],
  [
    "Can I use my own documents?",
    "This online preview uses fictional examples only. The local app supports pasted text, TXT, PDF, DOCX and images. For now, use fictional material there too.",
  ],
  [
    "How does ConflictLens find differences?",
    "The workspace checks supported phrases such as copy counts and dates. The illustrations here are guided examples. The optional AI checks use only two fixed samples. Always read the originals before deciding.",
  ],
  [
    "How do I return to an earlier review?",
    "Use the same Google account, then open Decisions. Choose an item to see the evidence and your notes. Sample reviews in this browser stay separate from your signed-in workspace.",
  ],
];
export default function Welcome({ login }: { login?: () => Promise<void> }) {
  const [which, choose] = useState(0),
    [guest, enter] = useState(false),
    [large, size] = useState(false),
    [step, show] = useState(-1),
    [resume, setResume] = useState(false);
  const e = examples[which];
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        size(localStorage.getItem("lens-type") === "big");
        setResume(!!localStorage.getItem("conflictlens-v1-samples"));
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, [guest]);
  function start() {
    enter(true);
    window.scrollTo(0, 0);
  }
  if (guest)
    return (
      <>
        <div className="guestStrip">
          <button
            onClick={() => {
              enter(false);
              window.scrollTo(0, 0);
            }}
          >
            <ArrowLeft />
            Back to home
          </button>
          <span>Practice workspace · Saved in this browser</span>
        </div>
        <Workspace restricted practice />
      </>
    );
  return (
    <div className={"welcome" + (large ? " largeText" : "")}>
      <a className="skipLink" href="#intro">
        Skip to example
      </a>
      <header className="welcomeHead">
        <div className="frame">
          <Logo />
          <div className="homeNav">
            <a href="#steps">How it works</a>
            <a href="#questions">FAQ</a>
          </div>
          <div className="homeActions">
            <button
              aria-label="Larger text"
              aria-pressed={large}
              onClick={() => {
                size(!large);
                try {
                  localStorage.setItem("lens-type", large ? "normal" : "big");
                } catch {}
              }}
            >
              <ZoomIn />
              <span>Text size</span>
            </button>
            {login ? (
              <form action={login}>
                <button className="google">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.6 12.2c0-.8-.1-1.6-.2-2.2H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-2 3.3-4.8 3.3-8.2"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3 0 5.5-1 7.3-2.6l-3.6-2.8c-3.3 2.2-8.3.8-9.9-3.5H2v2.8A11 11 0 0 0 12 23"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.8 14.1a7 7 0 0 1 0-4.2V7.1H2a11 11 0 0 0 0 9.8Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.4c1.7 0 3 .6 4.2 1.6l3.2-3.2A11 11 0 0 0 2 7.1l3.8 2.8A6.6 6.6 0 0 1 12 5.4"
                    />
                  </svg>
                  Sign in with Google
                </button>
              </form>
            ) : (
              <Link className="google" href="/">
                Open workspace
              </Link>
            )}
          </div>
        </div>
      </header>
      <main id="intro">
        <div className="hero frame">
          <div className="heroText">
            <div className="kicker">
              <span>
                <ScanSearch />
              </span>{" "}
              Document comparison
            </div>
            <h1>
              Spot the conflict.
              <br />
              <em>Get clarity.</em>
            </h1>
            <p>
              When two messages say different things, see exactly what changed
              and what to ask next.
            </p>
            <div className="heroActions">
              <button className="blueBtn" onClick={start}>
                {resume ? "Resume practice" : "Try a sample"}
                <ArrowRight />
              </button>
              <button className="guideBtn" onClick={() => show(0)}>
                <span>
                  <Play fill="currentColor" />
                </span>
                Quick tour
              </button>
            </div>
            <div className="hint">
              <LockKeyhole />
              No sign-in needed for samples
            </div>
          </div>
          <div className="demoCanvas" aria-label="Interactive examples">
            <div className="exampleTabs">
              {examples.map(({ name }, i) => (
                <button
                  key={name}
                  aria-pressed={i === which}
                  onClick={() => choose(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="demoStack" key={e.name} aria-live="polite">
              <div className="paper paperA">
                <div>
                  <span>
                    <FileText />
                  </span>
                  {e.a}
                  <small>Source A</small>
                </div>
                <p>
                  {e.x}
                  <mark>{e.left}</mark>
                  {e.end}
                </p>
              </div>
              <div className="paper paperB">
                <div>
                  <span>
                    <MessageSquareText />
                  </span>
                  {e.b}
                  <small>Source B</small>
                </div>
                <p>
                  {e.y}
                  <mark>{e.right}</mark>
                  {e.end}
                </p>
              </div>
              <svg
                className="bracket"
                viewBox="0 0 45 150"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 6H22Q36 6 36 20V130Q36 144 22 144H5"
                  stroke="#557cef"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
                <circle cx="5" cy="6" r="4" fill="#4267e7" />
                <circle cx="5" cy="144" r="4" fill="#4267e7" />
              </svg>
              <button className="finding" onClick={() => show(3)}>
                <span>
                  <TriangleAlert />
                </span>
                <span>
                  {e.label}
                  <small>
                    {e.left} or {e.right}?
                  </small>
                </span>
                <span>
                  Draft a reply <ArrowRight />
                </span>
              </button>
            </div>
          </div>
        </div>
        <section id="steps" className="frame">
          <h2>How it works</h2>
          <div className="steps">
            {steps.map(([title, desc], i) => {
              const Icon = [BookOpen, ScanSearch, MessageCircle][i];
              return (
                <button key={title} onClick={() => show(i)}>
                  <span className="stepIcon">
                    <Icon />
                  </span>
                  <span>
                    <strong>
                      {i + 1}. {title}
                    </strong>
                    <span>{desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <section id="questions" className="frame">
          <h2>
            <CircleHelp />
            Common questions
          </h2>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <ProductFooter>
        <button onClick={start}>
          Open sample workspace <ArrowRight />
        </button>
      </ProductFooter>
      <Dialog.Root
        open={step >= 0}
        onOpenChange={(v) => {
          if (!v) show(-1);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className={"welcome tour" + (large ? " largeText" : "")}
            aria-describedby={undefined}
          >
            <Dialog.Close aria-label="Close" className="tourClose">
              <X />
            </Dialog.Close>
            {step === 3 ? (
              <>
                <div className="kicker">
                  <Send />
                  Clarification draft
                </div>
                <Dialog.Title>Ask before you decide</Dialog.Title>
                <p>You can edit this message. Nothing is sent automatically.</p>
                <Reply key={which} initial={e.question} />
              </>
            ) : (
              step >= 0 && (
                <>
                  <div className="kicker">
                    <Sparkles /> Quick tour · {step + 1} of 3
                  </div>
                  <Dialog.Title>{steps[step][0]}</Dialog.Title>
                  <p>{steps[step][1]}</p>
                  <div className="tourCard">
                    {step === 0 ? (
                      <>
                        <div>
                          <FileText />
                          {e.a}
                        </div>
                        <div>
                          <MessageSquareText />
                          {e.b}
                        </div>
                      </>
                    ) : step === 1 ? (
                      <>
                        <div>
                          {e.a}
                          <mark>{e.left}</mark>
                        </div>
                        <div>
                          {e.b}
                          <mark>{e.right}</mark>
                        </div>
                      </>
                    ) : (
                      e.question
                    )}
                  </div>
                  <div className="heroActions">
                    {step > 0 && (
                      <button
                        className="guideBtn"
                        onClick={() => show(step - 1)}
                      >
                        <ArrowLeft />
                        Back
                      </button>
                    )}
                    <button
                      className="blueBtn"
                      onClick={() => {
                        if (step === 2) {
                          show(-1);
                          start();
                        } else show(step + 1);
                      }}
                    >
                      {step === 2 ? "Try a sample" : "Next"}
                      <ArrowRight />
                    </button>
                  </div>
                </>
              )
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
