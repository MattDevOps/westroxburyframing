"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Change = { id: string; date: string; title: string; details: string | null };
type Week = {
  week: string;
  contactForms: number;
  quoteRequests: number;
  bookings: number;
  giftCards: number;
  giftCardSales: number;
  popupSignups: number;
  phoneTaps: number;
  phoneTapsFromAds: number;
  directions: number;
  directionsFromAds: number;
  adSpend: number | null;
  adClicks: number | null;
  adImpressions: number | null;
  adCalls: number | null;
  shopSales: number | null;
  shopOrders: number | null;
  notes: string | null;
  changes: Change[];
};

/** Our own phone/directions counters started on this date. */
const EVENTS_SINCE = "2026-12-07";
/** The week the improvement program (tracking, holiday promo, ads fixes) began. */
const PROGRAM_START = "2026-12-07";

const money = (cents: number | null | undefined) =>
  cents == null ? "—" : `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const num = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-US"));

function weekLabel(key: string) {
  const s = new Date(`${key}T12:00:00Z`);
  const e = new Date(s.getTime() + 6 * 864e5);
  const f = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${f(s)} – ${f(e)}`;
}

/** Website leads we can count automatically. Calls from Google ads are added on top when entered. */
function leadsOf(w: Week) {
  return w.contactForms + w.quoteRequests + w.bookings + w.giftCards + w.phoneTaps;
}

function avg(list: Week[], pick: (w: Week) => number | null): number | null {
  const vals = list.map(pick).filter((v): v is number => v != null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export default function ResultsPage() {
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/staff/api/results?weeks=16", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setWeeks(data.weeks);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Before = the 4 most recent normal weeks before the improvement program started
  // (weeks noted as "website down" are skipped). After = the last full week since then.
  const summary = useMemo(() => {
    if (!weeks.length) return null;
    const startKey = weekKeyOf(PROGRAM_START);
    const isOutage = (w: Week) => /down|outage|website back/i.test(w.notes || "");
    const before = weeks.filter((w) => w.week < startKey && !isOutage(w)).slice(-4);
    const fullWeeks = weeks.slice(0, -1); // current week is still in progress
    const lastFull = fullWeeks[fullWeeks.length - 1];
    const last = lastFull && lastFull.week >= startKey ? lastFull : undefined;
    const current = weeks[weeks.length - 1];
    const cpl = (spend: number | null, leads: number | null) =>
      spend != null && leads ? spend / leads : null;
    const beforeLeads = avg(before, (w) => leadsOf(w) + (w.adCalls ?? 0));
    const beforeSpend = avg(before, (w) => w.adSpend);
    return {
      before,
      last,
      current,
      rows: [
        {
          label: "Leads (forms, quotes, bookings, gift cards, calls)",
          before: beforeLeads,
          after: last ? leadsOf(last) + (last.adCalls ?? 0) : null,
          fmt: (v: number | null) => (v == null ? "—" : v.toFixed(v % 1 ? 1 : 0)),
          goodWhenUp: true,
        },
        {
          label: "Google Ads spend",
          before: beforeSpend,
          after: last?.adSpend ?? null,
          fmt: money,
          goodWhenUp: null,
        },
        {
          label: "Ad spend per lead",
          before: cpl(beforeSpend, beforeLeads),
          after: last ? cpl(last.adSpend, leadsOf(last) + (last.adCalls ?? 0)) : null,
          fmt: money,
          goodWhenUp: false,
        },
        {
          label: "Shop sales",
          before: avg(before, (w) => w.shopSales),
          after: last?.shopSales ?? null,
          fmt: money,
          goodWhenUp: true,
        },
        {
          label: "Framing orders",
          before: avg(before, (w) => w.shopOrders),
          after: last?.shopOrders ?? null,
          fmt: (v: number | null) => (v == null ? "—" : v.toFixed(v % 1 ? 1 : 0)),
          goodWhenUp: true,
        },
      ],
    };
  }, [weeks]);

  const allChanges = useMemo(() => weeks.flatMap((w) => w.changes).reverse(), [weeks]);
  const newestFirst = useMemo(() => [...weeks].reverse(), [weeks]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Results</h1>
        <p className="text-sm text-neutral-600 mt-1 max-w-3xl">
          Week-by-week customers and spending, so every marketing change can be judged by real results.
          Website numbers fill in automatically. Ad and shop numbers are entered once a week.
        </p>
      </div>

      {error && <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}
      {loading && !weeks.length && <div className="text-sm text-neutral-500">Loading…</div>}

      {summary && (
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="font-semibold text-neutral-900">Before vs. after</h2>
            <p className="text-xs text-neutral-500">
              Before = weekly average of {summary.before.length ? `${weekLabel(summary.before[0].week)} → ${weekLabel(summary.before[summary.before.length - 1].week)}` : "—"}
              {" "}(normal weeks before Dec 7; outage weeks skipped). After ={" "}
              {summary.last ? `last full week (${weekLabel(summary.last.week)})` : "first full week after Dec 7 — shows here next Monday"}.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {summary.rows.map((r) => {
              const delta = r.before != null && r.after != null && r.before !== 0 ? (r.after - r.before) / r.before : null;
              const good = delta == null || r.goodWhenUp == null ? null : r.goodWhenUp ? delta > 0 : delta < 0;
              return (
                <div key={r.label} className="rounded-lg border border-neutral-200 p-4">
                  <div className="text-xs text-neutral-500 leading-snug min-h-[2.5em]">{r.label}</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-neutral-900 tabular-nums">{r.fmt(r.after)}</span>
                    {delta != null && Math.abs(delta) >= 0.005 && (
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          good == null ? "text-neutral-500" : good ? "text-green-700" : "text-red-700"
                        }`}
                      >
                        {delta > 0 ? "▲" : "▼"} {Math.abs(delta * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-neutral-500 mt-1 tabular-nums">before: {r.fmt(r.before)} / week</div>
                </div>
              );
            })}
          </div>
          {summary.current && (
            <p className="text-xs text-neutral-500 mt-3">
              This week so far ({weekLabel(summary.current.week)}): {leadsOf(summary.current)} website leads,{" "}
              {summary.current.phoneTaps} phone taps ({summary.current.phoneTapsFromAds} from ads),{" "}
              {summary.current.directions} directions clicks.
            </p>
          )}
        </section>
      )}

      {weeks.length > 0 && (
        <section className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200">
            <h2 className="font-semibold text-neutral-900">Week by week</h2>
            <p className="text-xs text-neutral-500 mt-1">
              Weeks run Monday–Sunday. Phone taps and directions clicks are counted from {weekLabel(EVENTS_SINCE).split(" –")[0]}, 2026; “ads” means the
              visitor first arrived from a Google ad. Click <b>Enter numbers</b> to add that week’s Google Ads and shop totals.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-neutral-50 text-neutral-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Week</th>
                  <th className="px-3 py-2 text-right font-medium" title="Taps on the phone number (from ads)">Phone taps</th>
                  <th className="px-3 py-2 text-right font-medium">Directions</th>
                  <th className="px-3 py-2 text-right font-medium">Contact</th>
                  <th className="px-3 py-2 text-right font-medium">Quotes</th>
                  <th className="px-3 py-2 text-right font-medium">Bookings</th>
                  <th className="px-3 py-2 text-right font-medium">Gift cards</th>
                  <th className="px-3 py-2 text-right font-medium">Popup</th>
                  <th className="px-3 py-2 text-right font-medium bg-neutral-100">Ad spend</th>
                  <th className="px-3 py-2 text-right font-medium bg-neutral-100">Ad clicks</th>
                  <th className="px-3 py-2 text-right font-medium bg-neutral-100">Ad calls</th>
                  <th className="px-3 py-2 text-right font-medium bg-neutral-100" title="Ad spend ÷ all leads that week">Spend / lead</th>
                  <th className="px-3 py-2 text-right font-medium">Shop sales</th>
                  <th className="px-3 py-2 text-right font-medium">Orders</th>
                  <th className="px-3 py-2 text-left font-medium">Changes made</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {newestFirst.map((w, i) => {
                  const tracked = w.week >= weekKeyOf(EVENTS_SINCE);
                  const leads = leadsOf(w) + (w.adCalls ?? 0);
                  const cpl = w.adSpend != null && leads ? w.adSpend / leads : null;
                  return (
                    <Row
                      key={w.week}
                      w={w}
                      current={i === 0}
                      tracked={tracked}
                      cpl={cpl}
                      editing={editing === w.week}
                      onEdit={() => setEditing(editing === w.week ? null : w.week)}
                      onSaved={() => {
                        setEditing(null);
                        load();
                      }}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ChangeLog changes={allChanges} onChanged={load} />
    </div>
  );
}

/** Monday of the week containing a YYYY-MM-DD date. */
function weekKeyOf(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - dow * 864e5).toISOString().slice(0, 10);
}

function Row({
  w,
  current,
  tracked,
  cpl,
  editing,
  onEdit,
  onSaved,
}: {
  w: Week;
  current: boolean;
  tracked: boolean;
  cpl: number | null;
  editing: boolean;
  onEdit: () => void;
  onSaved: () => void;
}) {
  const td = "px-3 py-2 text-right tabular-nums";
  const withAds = (n: number, ads: number) => (
    <>
      {n}
      {ads > 0 && <span className="text-xs text-neutral-500"> ({ads} ads)</span>}
    </>
  );
  return (
    <>
      <tr className={`${w.changes.length ? "bg-amber-50/60" : ""} hover:bg-neutral-50 align-top`}>
        <td className="px-3 py-2 whitespace-nowrap text-neutral-800">
          {weekLabel(w.week)}
          {current && <span className="ml-1 text-xs text-neutral-500">(so far)</span>}
        </td>
        <td className={td}>{tracked ? withAds(w.phoneTaps, w.phoneTapsFromAds) : <span className="text-neutral-400">—</span>}</td>
        <td className={td}>{tracked ? withAds(w.directions, w.directionsFromAds) : <span className="text-neutral-400">—</span>}</td>
        <td className={td}>{w.contactForms}</td>
        <td className={td}>{w.quoteRequests}</td>
        <td className={td}>{w.bookings}</td>
        <td className={td}>
          {w.giftCards}
          {w.giftCardSales > 0 && <span className="text-xs text-neutral-500"> ({money(w.giftCardSales)})</span>}
        </td>
        <td className={td}>{w.popupSignups}</td>
        <td className={`${td} bg-neutral-50/70`}>{money(w.adSpend)}</td>
        <td className={`${td} bg-neutral-50/70`}>{num(w.adClicks)}</td>
        <td className={`${td} bg-neutral-50/70`}>{num(w.adCalls)}</td>
        <td className={`${td} bg-neutral-50/70`}>{money(cpl)}</td>
        <td className={td}>{money(w.shopSales)}</td>
        <td className={td}>{num(w.shopOrders)}</td>
        <td className="px-3 py-2 text-left text-xs text-neutral-700 min-w-[20rem]">
          {w.changes.map((c) => (
            <div key={c.id}>
              <span className="text-amber-700">●</span> {c.title}
            </div>
          ))}
          {w.notes && <div className="text-neutral-500 italic">{w.notes}</div>}
        </td>
        <td className="px-3 py-2 text-right">
          <button onClick={onEdit} className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap">
            {editing ? "Close" : "Enter numbers"}
          </button>
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={16} className="bg-neutral-50 px-5 py-4">
            <WeekForm w={w} onSaved={onSaved} />
          </td>
        </tr>
      )}
    </>
  );
}

function WeekForm({ w, onSaved }: { w: Week; onSaved: () => void }) {
  const dollars = (c: number | null) => (c == null ? "" : String(c / 100));
  const [f, setF] = useState({
    adSpend: dollars(w.adSpend),
    adClicks: w.adClicks?.toString() ?? "",
    adImpressions: w.adImpressions?.toString() ?? "",
    adCalls: w.adCalls?.toString() ?? "",
    shopSales: dollars(w.shopSales),
    shopOrders: w.shopOrders?.toString() ?? "",
    notes: w.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    const res = await fetch("/staff/api/results", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week: w.week, ...f }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error || "Could not save");
    onSaved();
  }

  const field = (key: keyof typeof f, label: string, hint?: string, prefix?: string) => (
    <label className="block">
      <span className="block text-xs font-medium text-neutral-700">{label}</span>
      <div className="mt-1 flex items-center rounded-md border border-neutral-300 bg-white focus-within:ring-2 focus-within:ring-blue-500">
        {prefix && <span className="pl-2 text-neutral-400 text-sm">{prefix}</span>}
        <input
          inputMode="decimal"
          value={f[key]}
          onChange={(e) => setF({ ...f, [key]: e.target.value.replace(/[^0-9.]/g, "") })}
          className="w-full rounded-md px-2 py-1.5 text-sm outline-none"
        />
      </div>
      {hint && <span className="block text-[11px] text-neutral-500 mt-0.5">{hint}</span>}
    </label>
  );

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-neutral-800">Numbers for {weekLabel(w.week)}</div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {field("adSpend", "Ad spend", "Google Ads → Cost", "$")}
        {field("adClicks", "Ad clicks", "Google Ads → Clicks")}
        {field("adImpressions", "Ad impressions", "Google Ads → Impr.")}
        {field("adCalls", "Ad calls", "Google Ads → Phone call leads")}
        {field("shopSales", "Shop sales", "Square / register total", "$")}
        {field("shopOrders", "Framing orders", "Orders written this week")}
      </div>
      <label className="block">
        <span className="block text-xs font-medium text-neutral-700">Note (optional)</span>
        <input
          value={f.notes}
          onChange={(e) => setF({ ...f, notes: e.target.value })}
          placeholder="e.g. website down Thu–Sun"
          className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </label>
      {err && <div className="text-sm text-red-700">{err}</div>}
      <button
        onClick={save}
        disabled={busy}
        className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save week"}
      </button>
    </div>
  );
}

function ChangeLog({ changes, onChanged }: { changes: Change[]; onChanged: () => void }) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const [date, setDate] = useState(today);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!title.trim()) return;
    setBusy(true);
    const res = await fetch("/staff/api/results/changes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, title, details }),
    });
    setBusy(false);
    if (res.ok) {
      setTitle("");
      setDetails("");
      onChanged();
    } else alert("Could not save");
  }

  async function remove(c: Change) {
    if (!confirm(`Remove “${c.title}” from the change log?`)) return;
    await fetch(`/staff/api/results/changes?id=${encodeURIComponent(c.id)}`, { method: "DELETE" });
    onChanged();
  }

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5">
      <h2 className="font-semibold text-neutral-900">Change log</h2>
      <p className="text-xs text-neutral-500 mt-1">
        Every change to ads, the website or offers, with its date, so results can be compared before and after. Weeks with a
        change are highlighted in the table.
      </p>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-[10rem_1fr_1fr_auto] gap-2 items-end">
        <label className="block">
          <span className="block text-xs font-medium text-neutral-700">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-neutral-700">What changed</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Ads bidding → Maximize conversions" className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-neutral-700">Details (optional)</span>
          <input value={details} onChange={(e) => setDetails(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <button onClick={add} disabled={busy || !title.trim()} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50">
          Add
        </button>
      </div>
      {changes.length > 0 && (
        <ul className="mt-4 divide-y divide-neutral-100 text-sm">
          {changes.map((c) => (
            <li key={c.id} className="py-2 flex items-start gap-3">
              <span className="text-neutral-500 tabular-nums w-24 shrink-0">
                {new Date(c.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
              </span>
              <span className="flex-1 min-w-0 break-words">
                <span className="text-neutral-900">{c.title}</span>
                {c.details && <span className="block text-xs text-neutral-500">{c.details}</span>}
              </span>
              <button onClick={() => remove(c)} className="text-xs text-neutral-400 hover:text-red-700">
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
