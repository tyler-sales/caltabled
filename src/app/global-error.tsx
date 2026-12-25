"use client";

/** Only shown when the root layout itself fails, so it can't rely on the site's styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ font: "1rem/1.5 -apple-system, system-ui, sans-serif", colorScheme: "light dark", maxWidth: "36rem", margin: "3rem auto", padding: "0 1.25rem" }}>
        <title>Something broke | caltabled</title>
        <h1>The site didn&apos;t load</h1>
        <p>Something broke on our side. Your quiz answers are still saved in this browser.</p>
        <button type="button" onClick={() => retry()} style={{ font: "inherit", fontWeight: 600, minHeight: 44, padding: "0 1.25rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
