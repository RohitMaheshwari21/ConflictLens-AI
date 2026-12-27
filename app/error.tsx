"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="shell p-12">
      <h1>Unable to open workspace</h1>
      <button className="primary" onClick={reset}>
        Retry
      </button>
    </main>
  );
}
