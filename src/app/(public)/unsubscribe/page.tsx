"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function UnsubscribeInner() {
  const params = useSearchParams();
  const c = params.get("c") || "";
  const t = params.get("t") || "";
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function confirm() {
    setState("working");
    try {
      const res = await fetch("/api/public/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ c, t }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setState("done");
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
      setState("error");
    }
  }

  const invalid = !c || !t;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 pt-32 pb-20 bg-background">
      <div className="max-w-md w-full text-center border border-border rounded-sm p-10 bg-card">
        <h1 className="font-serif text-3xl text-foreground mb-4">
          {state === "done" ? "You're unsubscribed" : "Unsubscribe"}
        </h1>
        {state === "done" ? (
          <p className="text-muted-foreground leading-relaxed">
            You won&rsquo;t receive promotional emails from West Roxbury Framing anymore. You&rsquo;ll
            still get messages about your own orders, like pickup notices and receipts.
          </p>
        ) : invalid ? (
          <p className="text-muted-foreground leading-relaxed">
            This link is incomplete. Please use the unsubscribe link from your email, or call us at{" "}
            <a href="tel:16173273890" className="text-gold">617-327-3890</a>.
          </p>
        ) : (
          <>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Stop receiving promotional emails from West Roxbury Framing? You&rsquo;ll still get
              messages about your own orders.
            </p>
            <button
              onClick={confirm}
              disabled={state === "working"}
              className="px-8 py-3.5 bg-gold text-primary-foreground font-semibold tracking-wide uppercase text-sm rounded-sm hover:opacity-90 disabled:opacity-50"
            >
              {state === "working" ? "Unsubscribing…" : "Unsubscribe me"}
            </button>
            {state === "error" && <p className="text-red-600 text-sm mt-4">{error}</p>}
          </>
        )}
        <div className="mt-8">
          <Link href="/" className="text-gold text-sm uppercase tracking-wide">
            Back to westroxburyframing.com
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={null}>
      <UnsubscribeInner />
    </Suspense>
  );
}
