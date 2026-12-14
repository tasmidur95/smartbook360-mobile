"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <div id="pwa-app-view" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card" style={{ maxWidth: 360, width: "100%", padding: 24, textAlign: "center", display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>কিছু একটা সমস্যা হয়েছে</h2>
        <p className="muted" style={{ fontSize: 14 }}>
          অ্যাপটি পুনরায় লোড করলে ঠিক হয়ে যাবে। Something went wrong — please try again.
        </p>
        <button className="btn primary block" onClick={reset}>
          আবার চেষ্টা করুন · Try again
        </button>
      </div>
    </div>
  );
}
