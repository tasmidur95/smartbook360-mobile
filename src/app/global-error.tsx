"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="bn">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, fontFamily: "sans-serif", background: "var(--bg, #f5f6f8)", color: "var(--ink, #0b1220)" }}>
        <div style={{ maxWidth: 360, width: "100%", padding: 24, borderRadius: 16, background: "var(--surface, #fff)", border: "1px solid var(--line, #e6e9ee)", textAlign: "center" }}>
          <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>কিছু একটা সমস্যা হয়েছে</h2>
          <p style={{ fontSize: 14, opacity: 0.75, margin: "0 0 16px" }}>Please reload the app to continue.</p>
          <button
            onClick={reset}
            style={{ width: "100%", minHeight: 48, borderRadius: 12, border: 0, background: "var(--brand, #007563)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer" }}
          >
            আবার চেষ্টা করুন · Try again
          </button>
        </div>
      </body>
    </html>
  );
}
