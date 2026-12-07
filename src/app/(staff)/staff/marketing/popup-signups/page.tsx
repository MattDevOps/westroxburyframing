"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type PromoRow = {
  id: string;
  code: string;
  percentOff: number;
  createdAt: string;
  redeemedAt: string | null;
  redeemedNote: string | null;
  redeemedBy: { name: string } | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    marketingOptIn: boolean;
    _count: { orders: number };
  };
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function PopupSignupsPage() {
  const [rows, setRows] = useState<PromoRow[]>([]);
  const [stats, setStats] = useState({ total: 0, redeemed: 0, unused: 0 });
  const [legacy, setLegacy] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "unused" | "redeemed">("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/staff/api/promo-codes?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setRows(data.codes);
      setStats(data.stats);
      setLegacy(!!data.legacyCodeSearched);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function redeem(row: PromoRow) {
    const note = prompt(
      `Redeem ${row.code} for ${row.customer.email || row.customer.firstName}?\n\nOptional: order number or note`,
      ""
    );
    if (note === null) return;
    setBusyId(row.id);
    const res = await fetch(`/staff/api/promo-codes/${row.id}/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) alert(data.error || "Could not redeem");
    load();
  }

  async function undo(row: PromoRow) {
    if (!confirm(`Undo the redemption of ${row.code}? It will become usable again.`)) return;
    setBusyId(row.id);
    const res = await fetch(`/staff/api/promo-codes/${row.id}/redeem`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) alert(data.error || "Could not undo");
    load();
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Popup Signups</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Emails collected by the &ldquo;Get 10% Off&rdquo; popup on the website. Each signup gets a personal
          code that can be redeemed once. When a customer shows their code, search it here and click Redeem.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 max-w-xl">
        {[
          ["Signups", stats.total],
          ["Unused codes", stats.unused],
          ["Redeemed", stats.redeemed],
        ].map(([label, n]) => (
          <div key={label as string} className="rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="text-xs text-neutral-500">{label}</div>
            <div className="text-2xl font-bold text-neutral-900">{n}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search code (e.g. WELCOME-7K3FQ9), email, or name"
          className="flex-1 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm"
          autoFocus
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as any)}
          className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm"
        >
          <option value="all">All</option>
          <option value="unused">Unused</option>
          <option value="redeemed">Redeemed</option>
        </select>
      </div>

      {legacy && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>WELCOME10</strong> is the old shared code that everyone received before personal codes. It
          can&rsquo;t be tracked per person. Honor it for first-time customers, and ask for their email to find
          their personal code here if they have one.
        </div>
      )}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      <div className="rounded-2xl border border-neutral-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3">Signed up</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading && rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-neutral-500">Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-neutral-500">No signups match.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3 whitespace-nowrap text-neutral-600">{fmt(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/staff/customers/${r.customer.id}`} className="font-medium text-neutral-900 hover:underline">
                      {r.customer.email || `${r.customer.firstName} ${r.customer.lastName}`}
                    </Link>
                    {!r.customer.marketingOptIn && (
                      <span className="ml-2 text-xs text-neutral-400">(unsubscribed)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold tracking-wide">{r.code}</td>
                  <td className="px-4 py-3 text-neutral-600">{r.customer._count.orders}</td>
                  <td className="px-4 py-3">
                    {r.redeemedAt ? (
                      <div>
                        <span className="inline-block rounded-full bg-green-100 text-green-800 px-2 py-0.5 text-xs font-medium">
                          Redeemed {fmt(r.redeemedAt)}
                        </span>
                        <div className="text-xs text-neutral-500 mt-1">
                          {r.redeemedBy?.name ? `by ${r.redeemedBy.name}` : ""}
                          {r.redeemedNote ? ` · ${r.redeemedNote}` : ""}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-block rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                        Unused
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {r.redeemedAt ? (
                      <button
                        onClick={() => undo(r)}
                        disabled={busyId === r.id}
                        className="text-xs text-neutral-500 hover:text-neutral-800 underline disabled:opacity-50"
                      >
                        Undo
                      </button>
                    ) : (
                      <button
                        onClick={() => redeem(r)}
                        disabled={busyId === r.id}
                        className="rounded-xl bg-black text-white px-4 py-1.5 text-xs font-medium hover:bg-neutral-800 disabled:opacity-50"
                      >
                        Redeem
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
