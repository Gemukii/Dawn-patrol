"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

/**
 * Last-resort boundary: replaces the root layout when it fails, so it renders
 * its own document and cannot rely on globals.css, fonts or Tailwind. Styling
 * is inline and minimal on purpose.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#eef2f6",
          color: "#0f1d33",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          lineHeight: 1.5,
        }}
      >
        <title>Something went wrong · Dawn Patrol</title>
        <div style={{ background: "#0b1730", color: "#f3f1ec", padding: "20px 24px" }}>
          <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 24 }}>Dawn Patrol</span>
        </div>
        <main style={{ maxWidth: 640, margin: "0 auto", padding: "48px 24px" }}>
          <h1 style={{ fontFamily: "system-ui, sans-serif", fontWeight: 400, fontSize: 36, margin: 0 }}>
            Something went wrong.
          </h1>
          <p style={{ color: "#56637a", fontSize: 16 }}>
            The page could not be displayed. Try again in a moment. If it keeps failing, check the
            official Météo-France avalanche bulletin directly.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 8,
              padding: "12px 24px",
              border: 0,
              borderRadius: 999,
              background: "#0f1d33",
              color: "#eef2f6",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          <p
            style={{
              marginTop: 32,
              paddingTop: 24,
              borderTop: "1px solid #cdd6e1",
              color: "#56637a",
              fontSize: 14,
            }}
          >
            Dawn Patrol is a decision-support tool. It does not replace the official avalanche
            bulletin, or your own judgement in the field.
          </p>
        </main>
      </body>
    </html>
  );
}
