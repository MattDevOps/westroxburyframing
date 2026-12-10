"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Shield, ChevronDown, ChevronUp, Tag, ArrowUpDown } from "lucide-react";

const DEFAULT_COLORS = [
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#84cc16", // lime
];

type Notification = {
  at: string;
  method: "sms" | "email";
};

type Customer = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  organization?: string | null;
  preferredContact?: "email" | "call" | null;
  marketingOptIn?: boolean | null;
  createdAt?: string;
  lastCheckedInAt?: string | null;
  checkInHistory?: string[];
  lastNotifiedAt?: string | null;
  lastNotifiedMethod?: "sms" | "email" | null;
  notifications?: Notification[];
  _count?: { orders: number };
  lifetimeSpendCents?: number;
  lastOrderAt?: string | null;
};

type Backup = {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
};

export default function CustomersPage() {
  const [q, setQ] = useState("");
  const [selectedTagId, setSelectedTagId] = useState<string>("");
  const [tags, setTags] = useState<Array<{ id: string; name: string; color: string | null }>>([]);
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // Export / backup state
  const [showActions, setShowActions] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [showBackups, setShowBackups] = useState(false);
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  
  // Tag management state
  const [showTagManager, setShowTagManager] = useState(false);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [showCreateTag, setShowCreateTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const [savingTag, setSavingTag] = useState(false);
  
  // Sorting state
  const [sortBy, setSortBy] = useState<"name" | "dateAdded" | "lifetimeSpend">("dateAdded");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Pickup SMS state
  const [sendingPickupId, setSendingPickupId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [pickupFlash, setPickupFlash] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [expandedNotifications, setExpandedNotifications] = useState<Set<string>>(new Set());

  // Custom message state
  const [customMsgCustomer, setCustomMsgCustomer] = useState<Customer | null>(null);
  const [customMsgChannel, setCustomMsgChannel] = useState<"sms" | "email">("sms");
  const [customMsgSubject, setCustomMsgSubject] = useState("");
  const [customMsgBody, setCustomMsgBody] = useState("");
  const [customMsgSending, setCustomMsgSending] = useState(false);

  function openCustomMessage(customer: Customer) {
    setCustomMsgCustomer(customer);
    // Default channel to whichever the customer has on file (prefer SMS)
    setCustomMsgChannel(customer.phone ? "sms" : (customer.email ? "email" : "sms"));
    setCustomMsgSubject("");
    setCustomMsgBody("");
  }

  function closeCustomMessage() {
    setCustomMsgCustomer(null);
    setCustomMsgSubject("");
    setCustomMsgBody("");
  }

  async function sendCustomMessage() {
    if (!customMsgCustomer) return;
    const body = customMsgBody.trim();
    if (!body) {
      setPickupFlash({ kind: "err", text: "Message body is required." });
      return;
    }
    if (customMsgChannel === "sms" && !customMsgCustomer.phone) {
      setPickupFlash({ kind: "err", text: "Customer has no phone number on file." });
      return;
    }
    if (customMsgChannel === "email" && !customMsgCustomer.email) {
      setPickupFlash({ kind: "err", text: "Customer has no email address on file." });
      return;
    }

    const customer = customMsgCustomer;
    const name = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "this customer";
    setCustomMsgSending(true);
    setPickupFlash(null);
    try {
      const url =
        customMsgChannel === "sms"
          ? `/staff/api/customers/${customer.id}/notify-pickup`
          : `/staff/api/customers/${customer.id}/notify-pickup-email`;
      const payload =
        customMsgChannel === "sms"
          ? { message: body }
          : { subject: customMsgSubject.trim(), message: body };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      let data: any = null;
      try { data = raw ? JSON.parse(raw) : null; } catch {}
      if (!res.ok) {
        const msg = data?.error || (raw?.slice?.(0, 300) || "") || `Request failed (${res.status})`;
        throw new Error(`[${res.status}] ${msg}`);
      }

      const sentAt = new Date().toISOString();
      setRows((prev) =>
        prev.map((r) =>
          r.id === customer.id
            ? {
                ...r,
                lastNotifiedAt: sentAt,
                lastNotifiedMethod: customMsgChannel,
                notifications: [{ at: sentAt, method: customMsgChannel }, ...(r.notifications ?? [])],
              }
            : r
        )
      );
      setPickupFlash({
        kind: "ok",
        text: `Custom ${customMsgChannel === "sms" ? "SMS" : "email"} sent to ${name}`,
      });
      closeCustomMessage();
    } catch (e: any) {
      setPickupFlash({ kind: "err", text: `Failed: ${e?.message || "unknown error"}` });
    } finally {
      setCustomMsgSending(false);
    }
  }

  function toggleNotificationsExpanded(customerId: string) {
    setExpandedNotifications((prev) => {
      const next = new Set(prev);
      if (next.has(customerId)) next.delete(customerId);
      else next.add(customerId);
      return next;
    });
  }

  // Add customer state
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomerFirstName, setNewCustomerFirstName] = useState("");
  const [newCustomerLastName, setNewCustomerLastName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerOrganization, setNewCustomerOrganization] = useState("");
  const [newCustomerOrgAddressLine1, setNewCustomerOrgAddressLine1] = useState("");
  const [newCustomerOrgAddressLine2, setNewCustomerOrgAddressLine2] = useState("");
  const [newCustomerOrgCity, setNewCustomerOrgCity] = useState("");
  const [newCustomerOrgState, setNewCustomerOrgState] = useState("");
  const [newCustomerOrgZip, setNewCustomerOrgZip] = useState("");
  const [newCustomerAddressLine1, setNewCustomerAddressLine1] = useState("");
  const [newCustomerAddressLine2, setNewCustomerAddressLine2] = useState("");
  const [newCustomerCity, setNewCustomerCity] = useState("");
  const [newCustomerState, setNewCustomerState] = useState("");
  const [newCustomerZip, setNewCustomerZip] = useState("");
  const [newCustomerPreferredContact, setNewCustomerPreferredContact] = useState<"email" | "call">("email");
  const [newCustomerMarketingOptIn, setNewCustomerMarketingOptIn] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerError, setCustomerError] = useState<string | null>(null);

  async function load(search?: string) {
    setLoading(true);
    setErr(null);

    const query = (search ?? q).trim();
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (selectedTagId) params.set("tagId", selectedTagId);

    try {
      const res = await fetch(`/staff/api/customers?${params.toString()}`, {
        cache: "no-store",
        credentials: "same-origin",
      });

      const raw = await res.text();

      let data: any = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {}

      if (!res.ok) {
        const msg =
          data?.error ||
          (raw?.slice?.(0, 300) || "") ||
          `Request failed (${res.status})`;
        throw new Error(`[${res.status}] ${msg}`);
      }

      setRows(data?.customers || []);
    } catch (e: any) {
      setErr(e?.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTags();
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTagId]);

  async function loadTags() {
    try {
      const res = await fetch("/staff/api/customer-tags");
      if (res.ok) {
        const data = await res.json();
        setTags(data.tags || []);
      }
    } catch (e) {
      // Ignore
    }
  }

  async function createTag() {
    if (!newTagName.trim()) {
      alert("Tag name is required");
      return;
    }

    setSavingTag(true);
    try {
      const res = await fetch("/staff/api/customer-tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTagName.trim(),
          color: newTagColor,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create tag");
      }

      setNewTagName("");
      setNewTagColor("#3b82f6");
      setShowCreateTag(false);
      await loadTags();
    } catch (e: any) {
      alert(e.message || "Failed to create tag");
    } finally {
      setSavingTag(false);
    }
  }

  async function updateTag(id: string, name: string, color: string | null) {
    setSavingTag(true);
    try {
      const res = await fetch(`/staff/api/customer-tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update tag");
      }

      setEditingTag(null);
      await loadTags();
    } catch (e: any) {
      alert(e.message || "Failed to update tag");
    } finally {
      setSavingTag(false);
    }
  }

  async function deleteTag(id: string) {
    if (!confirm("Are you sure you want to delete this tag? It will be removed from all customers.")) {
      return;
    }

    setSavingTag(true);
    try {
      const res = await fetch(`/staff/api/customer-tags/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete tag");
      }

      await loadTags();
      if (selectedTagId === id) {
        setSelectedTagId("");
      }
    } catch (e: any) {
      alert(e.message || "Failed to delete tag");
    } finally {
      setSavingTag(false);
    }
  }

  async function createCustomer() {
    if (!newCustomerFirstName.trim() || !newCustomerLastName.trim()) {
      setCustomerError("First and last name are required");
      return;
    }

    if (!newCustomerEmail.trim() && !newCustomerPhone.trim()) {
      setCustomerError("Email or phone is required");
      return;
    }

    setSavingCustomer(true);
    setCustomerError(null);

    try {
      const res = await fetch("/staff/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: newCustomerFirstName.trim(),
          last_name: newCustomerLastName.trim(),
          email: newCustomerEmail.trim() || null,
          phone: newCustomerPhone.trim() || null,
          // Omitted when blank so a matched existing customer keeps its company
          organization: newCustomerOrganization.trim() || undefined,
          org_address_line1: newCustomerOrgAddressLine1.trim() || undefined,
          org_address_line2: newCustomerOrgAddressLine2.trim() || undefined,
          org_city: newCustomerOrgCity.trim() || undefined,
          org_state: newCustomerOrgState.trim() || undefined,
          org_zip: newCustomerOrgZip.trim() || undefined,
          address_line1: newCustomerAddressLine1.trim() || null,
          address_line2: newCustomerAddressLine2.trim() || null,
          city: newCustomerCity.trim() || null,
          state: newCustomerState.trim() || null,
          zip: newCustomerZip.trim() || null,
          preferred_contact: newCustomerPreferredContact,
          marketing_opt_in: newCustomerMarketingOptIn,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create customer");
      }

      // Reset form
      setNewCustomerFirstName("");
      setNewCustomerLastName("");
      setNewCustomerEmail("");
      setNewCustomerPhone("");
      setNewCustomerOrganization("");
      setNewCustomerOrgAddressLine1("");
      setNewCustomerOrgAddressLine2("");
      setNewCustomerOrgCity("");
      setNewCustomerOrgState("");
      setNewCustomerOrgZip("");
      setNewCustomerAddressLine1("");
      setNewCustomerAddressLine2("");
      setNewCustomerCity("");
      setNewCustomerState("");
      setNewCustomerZip("");
      setNewCustomerPreferredContact("email");
      setNewCustomerMarketingOptIn(false);
      setShowAddCustomer(false);

      // Reload customers list
      await load("");

      // Show success message
      if (data.existing) {
        alert(data.message || "Customer already exists and was updated");
      } else {
        alert("Customer created successfully!");
      }
    } catch (e: any) {
      setCustomerError(e.message || "Failed to create customer");
    } finally {
      setSavingCustomer(false);
    }
  }

  async function sendPickup(customer: Customer) {
    const name = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "this customer";
    if (!customer.phone) {
      setPickupFlash({ kind: "err", text: `${name} has no phone number on file.` });
      return;
    }
    if (!confirm(`Send pickup-ready SMS to ${name} (${customer.phone})?`)) return;

    setSendingPickupId(customer.id);
    setPickupFlash(null);
    try {
      const res = await fetch(`/staff/api/customers/${customer.id}/notify-pickup`, {
        method: "POST",
        credentials: "same-origin",
      });
      const raw = await res.text();
      let data: any = null;
      try { data = raw ? JSON.parse(raw) : null; } catch {}
      if (!res.ok) {
        const msg = data?.error || (raw?.slice?.(0, 300) || "") || `Request failed (${res.status})`;
        throw new Error(`[${res.status}] ${msg}`);
      }
      const sentAt = new Date().toISOString();
      setRows((prev) =>
        prev.map((r) =>
          r.id === customer.id
            ? {
                ...r,
                lastNotifiedAt: sentAt,
                lastNotifiedMethod: "sms",
                notifications: [{ at: sentAt, method: "sms" }, ...(r.notifications ?? [])],
              }
            : r
        )
      );
      setPickupFlash({ kind: "ok", text: `SMS sent to ${name} at ${customer.phone}` });
    } catch (e: any) {
      setPickupFlash({ kind: "err", text: `Failed: ${e?.message || "unknown error"}` });
    } finally {
      setSendingPickupId(null);
    }
  }

  async function sendPickupEmail(customer: Customer) {
    const name = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "this customer";
    if (!customer.email) {
      setPickupFlash({ kind: "err", text: `${name} has no email address on file.` });
      return;
    }
    if (!confirm(`Send pickup-ready email to ${name} (${customer.email})?`)) return;

    setSendingEmailId(customer.id);
    setPickupFlash(null);
    try {
      const res = await fetch(`/staff/api/customers/${customer.id}/notify-pickup-email`, {
        method: "POST",
        credentials: "same-origin",
      });
      const raw = await res.text();
      let data: any = null;
      try { data = raw ? JSON.parse(raw) : null; } catch {}
      if (!res.ok) {
        const msg = data?.error || (raw?.slice?.(0, 300) || "") || `Request failed (${res.status})`;
        throw new Error(`[${res.status}] ${msg}`);
      }
      const sentAt = new Date().toISOString();
      setRows((prev) =>
        prev.map((r) =>
          r.id === customer.id
            ? {
                ...r,
                lastNotifiedAt: sentAt,
                lastNotifiedMethod: "email",
                notifications: [{ at: sentAt, method: "email" }, ...(r.notifications ?? [])],
              }
            : r
        )
      );
      setPickupFlash({ kind: "ok", text: `Email sent to ${name} at ${customer.email}` });
    } catch (e: any) {
      setPickupFlash({ kind: "err", text: `Failed: ${e?.message || "unknown error"}` });
    } finally {
      setSendingEmailId(null);
    }
  }

  async function checkIn(customer: Customer) {
    const name = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "this customer";
    setCheckingInId(customer.id);
    setPickupFlash(null);
    try {
      const res = await fetch(`/staff/api/customers/${customer.id}/check-in`, {
        method: "POST",
        credentials: "same-origin",
      });
      const raw = await res.text();
      let data: any = null;
      try { data = raw ? JSON.parse(raw) : null; } catch {}
      if (!res.ok) {
        const msg = data?.error || (raw?.slice?.(0, 300) || "") || `Request failed (${res.status})`;
        throw new Error(`[${res.status}] ${msg}`);
      }
      const checkedInAt: string = data?.lastCheckedInAt || new Date().toISOString();
      const history: string[] = Array.isArray(data?.checkInHistory) ? data.checkInHistory : [checkedInAt];
      setRows((prev) =>
        prev.map((r) =>
          r.id === customer.id
            ? { ...r, lastCheckedInAt: checkedInAt, checkInHistory: history }
            : r
        )
      );
      setPickupFlash({ kind: "ok", text: `Checked in ${name} at ${new Date(checkedInAt).toLocaleString()}` });
    } catch (e: any) {
      setPickupFlash({ kind: "err", text: `Failed: ${e?.message || "unknown error"}` });
    } finally {
      setCheckingInId(null);
    }
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let result = rows;
    if (needle) {
      result = rows.filter((c) => {
        const name = `${c.firstName || ""} ${c.lastName || ""}`.toLowerCase();
        const email = (c.email || "").toLowerCase();
        const phone = (c.phone || "").toLowerCase();
        const organization = (c.organization || "").toLowerCase();
        return (
          name.includes(needle) ||
          email.includes(needle) ||
          phone.includes(needle) ||
          organization.includes(needle)
        );
      });
    }
    const sorted = [...result].sort((a, b) => {
      if (sortBy === "name") {
        const nameA = `${a.firstName || ""} ${a.lastName || ""}`.toLowerCase();
        const nameB = `${b.firstName || ""} ${b.lastName || ""}`.toLowerCase();
        return sortDir === "asc" ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      }
      if (sortBy === "lifetimeSpend") {
        const spendA = (a as Customer & { lifetimeSpendCents?: number }).lifetimeSpendCents ?? 0;
        const spendB = (b as Customer & { lifetimeSpendCents?: number }).lifetimeSpendCents ?? 0;
        return sortDir === "asc" ? spendA - spendB : spendB - spendA;
      }
      // dateAdded
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return sortDir === "asc" ? dateA - dateB : dateB - dateA;
    });
    return sorted;
  }, [q, rows, sortBy, sortDir]);

  async function handleBackup() {
    setBackingUp(true);
    setBackupMsg(null);
    try {
      const res = await fetch("/staff/api/customers/backup", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setBackupMsg(`Backup complete — ${data.backup.customerCount} customers saved.`);
      } else {
        setBackupMsg(`Backup failed: ${data.error || "Unknown error"}`);
      }
    } catch {
      setBackupMsg("Backup failed: network error.");
    } finally {
      setBackingUp(false);
    }
  }

  async function loadBackups() {
    setShowBackups(!showBackups);
    if (showBackups) return; // toggling off
    setLoadingBackups(true);
    try {
      const res = await fetch("/staff/api/customers/backup");
      const data = await res.json();
      setBackups(data.backups || []);
    } catch {
      setBackups([]);
    } finally {
      setLoadingBackups(false);
    }
  }

  return (
    <div className="sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="text-neutral-600 text-sm mt-1">
            {rows.length > 0 && !loading ? `${rows.length} customers` : "Search and manage customer records."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export / Backup dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50"
            >
              <Download size={14} />
              Export
              <ChevronDown size={14} className={showActions ? "rotate-180 transition-transform" : "transition-transform"} />
            </button>

            {showActions && (
              <div className="absolute right-0 mt-1 w-56 bg-white border border-neutral-200 rounded-xl shadow-lg z-20 py-1">
                <a
                  href="/staff/api/customers/export?format=csv"
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-neutral-50 w-full"
                  onClick={() => setShowActions(false)}
                >
                  <FileText size={14} className="text-green-600" />
                  Download CSV
                </a>
                <a
                  href="/staff/api/customers/export?format=json"
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-neutral-50 w-full"
                  onClick={() => setShowActions(false)}
                >
                  <FileText size={14} className="text-blue-600" />
                  Download JSON
                </a>
                <a
                  href="/staff/api/customers/export/pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-neutral-50 w-full"
                  onClick={() => setShowActions(false)}
                >
                  <FileText size={14} className="text-red-600" />
                  Print / Save as PDF
                </a>
                <div className="border-t border-neutral-200 my-1" />
                <button
                  onClick={() => { handleBackup(); setShowActions(false); }}
                  disabled={backingUp}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-neutral-50 w-full text-left"
                >
                  <Shield size={14} className="text-indigo-600" />
                  {backingUp ? "Backing up…" : "Backup Now"}
                </button>
                <button
                  onClick={() => { loadBackups(); setShowActions(false); }}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-neutral-50 w-full text-left"
                >
                  <Shield size={14} className="text-neutral-500" />
                  View Past Backups
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setShowAddCustomer(true)}
            className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50"
            title="Add a new customer to the database"
          >
            + Add Customer
          </button>
          <a
            href="/staff/orders/new"
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm"
            title="Create a new order (customer created during order intake)"
          >
            New order
          </a>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col my-auto">
            <div className="p-6 border-b border-neutral-200 flex-shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-neutral-900">Add Customer</h2>
                <button
                  onClick={() => {
                    setShowAddCustomer(false);
                    setCustomerError(null);
                    setNewCustomerFirstName("");
                    setNewCustomerLastName("");
                    setNewCustomerEmail("");
                    setNewCustomerPhone("");
                    setNewCustomerOrganization("");
                    setNewCustomerOrgAddressLine1("");
                    setNewCustomerOrgAddressLine2("");
                    setNewCustomerOrgCity("");
                    setNewCustomerOrgState("");
                    setNewCustomerOrgZip("");
                    setNewCustomerAddressLine1("");
                    setNewCustomerAddressLine2("");
                    setNewCustomerCity("");
                    setNewCustomerState("");
                    setNewCustomerZip("");
                    setNewCustomerPreferredContact("email");
                    setNewCustomerMarketingOptIn(false);
                  }}
                  className="text-neutral-500 hover:text-neutral-700"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {customerError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {customerError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCustomerFirstName}
                  onChange={(e) => setNewCustomerFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCustomerLastName}
                  onChange={(e) => setNewCustomerLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Email <span className="text-neutral-400">(or phone required)</span>
                </label>
                <input
                  type="email"
                  value={newCustomerEmail}
                  onChange={(e) => setNewCustomerEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Phone <span className="text-neutral-400">(or email required)</span>
                </label>
                <input
                  type="tel"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="e.g. 6175551234"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="pt-2 border-t border-neutral-200">
                <div className="text-xs font-medium text-neutral-700 mb-3">Company (Optional)</div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={newCustomerOrganization}
                    onChange={(e) => setNewCustomerOrganization(e.target.value)}
                    placeholder="e.g. Boston Police Dept"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                {newCustomerOrganization.trim() && (
                  <div className="space-y-3 mt-3">
                    <p className="text-xs text-neutral-500">
                      Billing address for the company. Leave blank to use their
                      personal address below.
                    </p>
                    <input
                      type="text"
                      value={newCustomerOrgAddressLine1}
                      onChange={(e) => setNewCustomerOrgAddressLine1(e.target.value)}
                      placeholder="Company street address"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={newCustomerOrgAddressLine2}
                      onChange={(e) => setNewCustomerOrgAddressLine2(e.target.value)}
                      placeholder="Suite, floor, mail stop, etc."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newCustomerOrgCity}
                        onChange={(e) => setNewCustomerOrgCity(e.target.value)}
                        placeholder="City"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={newCustomerOrgState}
                        onChange={(e) => setNewCustomerOrgState(e.target.value)}
                        placeholder="State"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      value={newCustomerOrgZip}
                      onChange={(e) => setNewCustomerOrgZip(e.target.value)}
                      placeholder="ZIP code"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-neutral-200">
                <div className="text-xs font-medium text-neutral-700 mb-3">Address (Optional)</div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Address Line 1
                    </label>
                    <input
                      type="text"
                      value={newCustomerAddressLine1}
                      onChange={(e) => setNewCustomerAddressLine1(e.target.value)}
                      placeholder="Street address"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      value={newCustomerAddressLine2}
                      onChange={(e) => setNewCustomerAddressLine2(e.target.value)}
                      placeholder="Apt, suite, unit, etc."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={newCustomerCity}
                        onChange={(e) => setNewCustomerCity(e.target.value)}
                        placeholder="City"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={newCustomerState}
                        onChange={(e) => setNewCustomerState(e.target.value)}
                        placeholder="State"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      ZIP Code
                    </label>
                    <input
                      type="text"
                      value={newCustomerZip}
                      onChange={(e) => setNewCustomerZip(e.target.value)}
                      placeholder="ZIP code"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Preferred Contact
                </label>
                <select
                  value={newCustomerPreferredContact}
                  onChange={(e) => setNewCustomerPreferredContact(e.target.value as "email" | "call")}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="email">Email</option>
                  <option value="call">Phone Call</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCustomerMarketingOptIn}
                    onChange={(e) => setNewCustomerMarketingOptIn(e.target.checked)}
                    className="rounded text-black focus:ring-black"
                  />
                  Add to email list (marketing opt-in)
                </label>
              </div>
            </div>

            <div className="p-6 border-t border-neutral-200 flex gap-3 flex-shrink-0">
              <button
                onClick={createCustomer}
                disabled={savingCustomer || !newCustomerFirstName.trim() || !newCustomerLastName.trim() || (!newCustomerEmail.trim() && !newCustomerPhone.trim())}
                className="flex-1 rounded-lg bg-black text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingCustomer ? "Creating..." : "Create Customer"}
              </button>
              <button
                onClick={() => {
                  setShowAddCustomer(false);
                  setCustomerError(null);
                  setNewCustomerFirstName("");
                  setNewCustomerLastName("");
                  setNewCustomerEmail("");
                  setNewCustomerPhone("");
                  setNewCustomerAddressLine1("");
                  setNewCustomerAddressLine2("");
                  setNewCustomerCity("");
                  setNewCustomerState("");
                  setNewCustomerZip("");
                  setNewCustomerPreferredContact("email");
                  setNewCustomerMarketingOptIn(false);
                }}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pickup SMS status message */}
      {pickupFlash && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            pickupFlash.kind === "ok"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {pickupFlash.text}
          <button onClick={() => setPickupFlash(null)} className="ml-2 underline text-xs">
            dismiss
          </button>
        </div>
      )}

      {/* Backup status message */}
      {backupMsg && (
        <div className={`rounded-xl border px-4 py-2.5 text-sm ${backupMsg.includes("failed") ? "bg-red-50 border-red-200 text-red-700" : "bg-green-50 border-green-200 text-green-700"}`}>
          {backupMsg}
          <button onClick={() => setBackupMsg(null)} className="ml-2 underline text-xs">dismiss</button>
        </div>
      )}

      {/* Past backups panel */}
      {showBackups && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Past Backups</h3>
            <button onClick={() => setShowBackups(false)} className="text-xs text-neutral-500 hover:text-neutral-700">Close</button>
          </div>
          {loadingBackups ? (
            <p className="text-sm text-neutral-500">Loading…</p>
          ) : backups.length === 0 ? (
            <p className="text-sm text-neutral-500">No backups found. Click &ldquo;Backup Now&rdquo; to create one.</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {backups.map((b) => (
                <a
                  key={b.pathname}
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-sm hover:bg-white rounded px-2 py-1.5"
                >
                  <span className="text-neutral-700 truncate">
                    {new Date(b.uploadedAt).toLocaleString()}
                    {b.pathname.includes("-auto") && (
                      <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">auto</span>
                    )}
                  </span>
                  <span className="text-xs text-neutral-400">{(b.size / 1024).toFixed(1)} KB</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email, phone…"
          className="w-full sm:w-auto sm:flex-1 max-w-lg rounded-xl border border-neutral-300 bg-white/5 px-4 py-3 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") load(q);
          }}
        />
        <select
          value={selectedTagId}
          onChange={(e) => setSelectedTagId(e.target.value)}
          className="rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm"
        >
          <option value="">All Tags</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm">
          <ArrowUpDown size={14} className="text-neutral-500 flex-shrink-0" />
          <select
            value={`${sortBy}-${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split("-") as ["name" | "dateAdded", "asc" | "desc"];
              setSortBy(field);
              setSortDir(dir);
            }}
            className="bg-transparent outline-none cursor-pointer text-sm py-1"
          >
            <option value="dateAdded-desc">Newest First</option>
            <option value="dateAdded-asc">Oldest First</option>
            <option value="name-asc">Name A — Z</option>
            <option value="name-desc">Name Z — A</option>
          </select>
        </div>
        <button
          onClick={() => setShowTagManager(true)}
          className="rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm hover:bg-neutral-50"
          title="Manage tags"
        >
          Manage Tags
        </button>
        <button onClick={() => load(q)} className="rounded-xl bg-black text-white px-4 py-3 text-sm">
          Search
        </button>
        <button
          onClick={() => {
            setQ("");
            setSelectedTagId("");
            load("");
          }}
          className="rounded-xl border border-neutral-300 px-4 py-3 text-sm"
          title="Clear search and reload all customers"
        >
          Clear
        </button>
      </div>

      {err ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 whitespace-pre-wrap">
          {err}
        </div>
      ) : null}

      <div className="rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="hidden lg:grid grid-cols-12 gap-3 bg-neutral-50 px-4 py-3 text-xs font-medium text-neutral-600">
          <button
            className={`col-span-2 flex items-center gap-1 text-left cursor-pointer select-none transition-colors ${
              sortBy === "name"
                ? "text-neutral-900 font-semibold"
                : "hover:text-neutral-900 underline decoration-dotted underline-offset-4 decoration-neutral-400"
            }`}
            onClick={() => {
              if (sortBy === "name") setSortDir(sortDir === "asc" ? "desc" : "asc");
              else { setSortBy("name"); setSortDir("asc"); }
            }}
          >
            Customer
            {sortBy === "name" ? (
              sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
            ) : (
              <ArrowUpDown size={11} className="text-neutral-400" />
            )}
          </button>
          <div className="col-span-2">Email</div>
          <div className="col-span-1">Phone</div>
          <button
            className={`col-span-1 flex items-center gap-1 text-left cursor-pointer select-none transition-colors ${
              sortBy === "lifetimeSpend"
                ? "text-neutral-900 font-semibold"
                : "hover:text-neutral-900 underline decoration-dotted underline-offset-4 decoration-neutral-400"
            }`}
            onClick={() => {
              if (sortBy === "lifetimeSpend") setSortDir(sortDir === "asc" ? "desc" : "asc");
              else { setSortBy("lifetimeSpend"); setSortDir("desc"); }
            }}
          >
            Lifetime
            {sortBy === "lifetimeSpend" ? (
              sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
            ) : (
              <ArrowUpDown size={11} className="text-neutral-400" />
            )}
          </button>
          <div className="col-span-1">Tags</div>
          <button
            className={`col-span-1 flex items-center gap-1 text-left cursor-pointer select-none transition-colors ${
              sortBy === "dateAdded"
                ? "text-neutral-900 font-semibold"
                : "hover:text-neutral-900 underline decoration-dotted underline-offset-4 decoration-neutral-400"
            }`}
            onClick={() => {
              if (sortBy === "dateAdded") setSortDir(sortDir === "asc" ? "desc" : "asc");
              else { setSortBy("dateAdded"); setSortDir("desc"); }
            }}
          >
            Added
            {sortBy === "dateAdded" ? (
              sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
            ) : (
              <ArrowUpDown size={11} className="text-neutral-400" />
            )}
          </button>
          <div className="col-span-1">Checked In</div>
          <div className="col-span-1">Last Notified</div>
          <div className="col-span-2 text-right">Notify Pickup</div>
        </div>

        {loading ? (
          <div className="p-4 text-sm text-neutral-500">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">No customers found.</div>
        ) : (
          filtered.map((c) => {
            const name = `${c.firstName || ""} ${c.lastName || ""}`.trim() || "Unnamed";
            const orderCount = c._count?.orders ?? 0;
            const hasPhone = Boolean(c.phone);
            return (
              <Link
                key={c.id}
                href={`/staff/customers/${c.id}`}
                className="grid grid-cols-2 lg:grid-cols-12 gap-x-3 gap-y-2 px-4 py-3 text-sm border-t border-neutral-200 hover:bg-neutral-50 items-center"
              >
                <div className="col-span-2 font-medium text-base lg:text-sm">
                  {name}
                  {c.organization && (
                    <div className="text-xs font-normal text-neutral-500 truncate">
                      {c.organization}
                    </div>
                  )}
                </div>
                <div className="col-span-2 text-neutral-600 truncate">{c.email || "—"}</div>
                <div className="col-span-1 text-neutral-600">{c.phone || "—"}</div>
                <div className="col-span-1">
                  <div className="font-medium text-neutral-900">
                    ${((c.lifetimeSpendCents ?? 0) / 100).toFixed(0)}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {orderCount} {orderCount === 1 ? "order" : "orders"}
                  </div>
                </div>
                <div className="col-span-1">
                  <div className="flex flex-wrap gap-1">
                    {(c as any).tagAssignments?.slice(0, 1).map((assignment: any) => (
                      <span
                        key={assignment.tag.id}
                        className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium border"
                        style={{
                          backgroundColor: assignment.tag.color ? `${assignment.tag.color}20` : "#f3f4f6",
                          borderColor: assignment.tag.color || "#d1d5db",
                          color: assignment.tag.color || "#374151",
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: assignment.tag.color || "#6b7280" }}
                        />
                        {assignment.tag.name}
                      </span>
                    ))}
                    {(c as any).tagAssignments?.length > 1 && (
                      <span className="text-xs text-neutral-500">
                        +{((c as any).tagAssignments?.length || 0) - 1}
                      </span>
                    )}
                  </div>
                </div>
                <div className="hidden lg:block col-span-1 text-neutral-600">
                  {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                </div>
                <div className="col-span-1 text-neutral-600 text-xs flex flex-col items-start gap-1">
                  {c.lastCheckedInAt ? (
                    <span
                      title={
                        (c.checkInHistory && c.checkInHistory.length > 0
                          ? c.checkInHistory
                          : [c.lastCheckedInAt]
                        )
                          .map((t, i) => `${i + 1}. ${new Date(t).toLocaleString()}`)
                          .join("\n")
                      }
                    >
                      {new Date(c.lastCheckedInAt).toLocaleDateString()}
                    </span>
                  ) : (
                    <span className="text-neutral-400">Never</span>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      checkIn(c);
                    }}
                    disabled={checkingInId === c.id}
                    className="rounded border border-emerald-400 bg-emerald-50 text-emerald-700 px-3 py-1.5 text-xs lg:px-1.5 lg:py-0.5 lg:text-[10px] font-medium hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Check in this customer now"
                  >
                    {checkingInId === c.id ? "…" : "Check in"}
                  </button>
                </div>
                <div className="col-span-2 lg:col-span-1 text-neutral-600 text-xs flex items-baseline gap-1.5 lg:block">
                  <span className="lg:hidden text-neutral-400">Last notified:</span>
                  {(() => {
                    const notifs = c.notifications ?? (
                      c.lastNotifiedAt && c.lastNotifiedMethod
                        ? [{ at: c.lastNotifiedAt, method: c.lastNotifiedMethod }]
                        : []
                    );
                    if (notifs.length === 0) {
                      return <span className="text-neutral-400">Never</span>;
                    }
                    const isExpanded = expandedNotifications.has(c.id);
                    const visible = isExpanded ? notifs : notifs.slice(0, 1);
                    const hiddenCount = notifs.length - visible.length;
                    return (
                      <div className="space-y-1">
                        {visible.map((n, i) => (
                          <div key={`${n.at}-${i}`} className="flex items-baseline gap-1.5">
                            <span className="text-neutral-400 uppercase tracking-wide text-[10px] font-medium w-9 flex-shrink-0">
                              {n.method}
                            </span>
                            <span>{new Date(n.at).toLocaleString()}</span>
                          </div>
                        ))}
                        {notifs.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleNotificationsExpanded(c.id);
                            }}
                            className="inline-flex items-center gap-0.5 text-[10px] text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp size={10} />
                                Hide
                              </>
                            ) : (
                              <>
                                <ChevronDown size={10} />
                                Show all ({hiddenCount} more)
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div className="col-span-2 flex items-center justify-stretch lg:justify-end gap-2 lg:gap-1.5 pt-1 lg:pt-0 [&>button]:flex-1 lg:[&>button]:flex-none [&>button]:min-h-[44px] lg:[&>button]:min-h-0 [&>button]:text-sm lg:[&>button]:text-xs [&>button]:py-2 lg:[&>button]:py-1">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      sendPickup(c);
                    }}
                    disabled={!hasPhone || sendingPickupId === c.id}
                    className="rounded-lg bg-black text-white px-2.5 py-1 text-xs font-medium hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
                    title={hasPhone ? "Send pickup-ready SMS" : "No phone number on file"}
                  >
                    {sendingPickupId === c.id ? "Sending…" : "SMS"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      sendPickupEmail(c);
                    }}
                    disabled={!c.email || sendingEmailId === c.id}
                    className="rounded-lg border border-neutral-300 bg-white text-neutral-900 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    title={c.email ? "Send pickup-ready email" : "No email address on file"}
                  >
                    {sendingEmailId === c.id ? "Sending…" : "Email"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openCustomMessage(c);
                    }}
                    disabled={!c.phone && !c.email}
                    className="rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-2.5 py-1 text-xs font-medium hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    title={c.phone || c.email ? "Send a custom SMS or email" : "No phone or email on file"}
                  >
                    Custom…
                  </button>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Custom Message Modal */}
      {customMsgCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-neutral-900">
                Send custom message to {`${customMsgCustomer.firstName || ""} ${customMsgCustomer.lastName || ""}`.trim() || "customer"}
              </h2>
              <button
                onClick={closeCustomMessage}
                disabled={customMsgSending}
                className="text-neutral-500 hover:text-neutral-700 disabled:opacity-40"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-2">Send via</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomMsgChannel("sms")}
                    disabled={!customMsgCustomer.phone || customMsgSending}
                    className={`flex-1 rounded-lg border-2 px-4 py-2 text-sm font-medium ${
                      customMsgChannel === "sms"
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400"
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                    title={customMsgCustomer.phone || "No phone on file"}
                  >
                    SMS{customMsgCustomer.phone ? ` (${customMsgCustomer.phone})` : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomMsgChannel("email")}
                    disabled={!customMsgCustomer.email || customMsgSending}
                    className={`flex-1 rounded-lg border-2 px-4 py-2 text-sm font-medium ${
                      customMsgChannel === "email"
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400"
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                    title={customMsgCustomer.email || "No email on file"}
                  >
                    Email{customMsgCustomer.email ? ` (${customMsgCustomer.email})` : ""}
                  </button>
                </div>
              </div>

              {customMsgChannel === "email" && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={customMsgSubject}
                    onChange={(e) => setCustomMsgSubject(e.target.value)}
                    placeholder="A message from West Roxbury Framing"
                    disabled={customMsgSending}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Message{customMsgChannel === "sms" && (
                    <span className="ml-1 text-neutral-400">({customMsgBody.length} chars)</span>
                  )}
                </label>
                <textarea
                  value={customMsgBody}
                  onChange={(e) => setCustomMsgBody(e.target.value)}
                  placeholder={
                    customMsgChannel === "sms"
                      ? "Type your text message here…"
                      : "Type your email here…"
                  }
                  rows={customMsgChannel === "email" ? 8 : 5}
                  disabled={customMsgSending}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  autoFocus
                />
              </div>

              <div className="flex gap-3 justify-end pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={closeCustomMessage}
                  disabled={customMsgSending}
                  className="rounded-lg border border-neutral-300 bg-white text-neutral-700 px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={sendCustomMessage}
                  disabled={
                    customMsgSending ||
                    !customMsgBody.trim() ||
                    (customMsgChannel === "sms" && !customMsgCustomer.phone) ||
                    (customMsgChannel === "email" && !customMsgCustomer.email)
                  }
                  className="rounded-lg bg-black text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 disabled:opacity-50"
                >
                  {customMsgSending
                    ? "Sending…"
                    : customMsgChannel === "sms"
                      ? "Send SMS"
                      : "Send Email"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tag Management Modal */}
      {showTagManager && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-neutral-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-neutral-900">Manage Customer Tags</h2>
                <button
                  onClick={() => {
                    setShowTagManager(false);
                    setShowCreateTag(false);
                    setEditingTag(null);
                    setNewTagName("");
                  }}
                  className="text-neutral-500 hover:text-neutral-700"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Create new tag */}
              {showCreateTag ? (
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <h3 className="text-sm font-semibold text-neutral-900 mb-4">Create New Tag</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Tag Name</label>
                      <input
                        type="text"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        placeholder="e.g., VIP, Artist, Wholesale"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-2">Color</label>
                      <div className="flex gap-2 flex-wrap">
                        {DEFAULT_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setNewTagColor(color)}
                            className={`w-8 h-8 rounded-lg border-2 ${
                              newTagColor === color ? "border-neutral-900" : "border-neutral-300"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={createTag}
                        disabled={savingTag || !newTagName.trim()}
                        className="rounded-lg bg-black text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {savingTag ? "Creating..." : "Create Tag"}
                      </button>
                      <button
                        onClick={() => {
                          setShowCreateTag(false);
                          setNewTagName("");
                        }}
                        className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowCreateTag(true)}
                  className="rounded-xl bg-black text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 flex items-center gap-2"
                >
                  <Tag size={16} />
                  Create New Tag
                </button>
              )}

              {/* Tags list */}
              {tags.length === 0 ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
                  <p className="text-neutral-600 text-sm mb-4">No tags yet</p>
                  <button
                    onClick={() => setShowCreateTag(true)}
                    className="rounded-xl bg-black text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800"
                  >
                    Create your first tag
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
                  <div className="divide-y divide-neutral-200">
                    {tags.map((tag) => (
                      <div key={tag.id} className="p-4 hover:bg-neutral-50">
                        {editingTag === tag.id ? (
                          <TagEditorInline
                            tag={tag}
                            onSave={(name, color) => updateTag(tag.id, name, color)}
                            onCancel={() => setEditingTag(null)}
                            saving={savingTag}
                          />
                        ) : (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block w-4 h-4 rounded-full"
                                style={{ backgroundColor: tag.color || "#6b7280" }}
                              />
                              <span className="font-medium text-neutral-900 text-sm">{tag.name}</span>
                            </div>
                            <div className="flex gap-3">
                              <button
                                onClick={() => setEditingTag(tag.id)}
                                className="text-xs text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteTag(tag.id)}
                                disabled={savingTag}
                                className="text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TagEditorInline({
  tag,
  onSave,
  onCancel,
  saving,
}: {
  tag: { id: string; name: string; color: string | null };
  onSave: (name: string, color: string | null) => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color || DEFAULT_COLORS[0]);

  return (
    <div className="space-y-3">
      <div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          autoFocus
        />
      </div>
      <div>
        <div className="text-xs text-neutral-600 mb-2">Color</div>
        <div className="flex gap-2 flex-wrap">
          {DEFAULT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded border-2 ${color === c ? "border-neutral-900" : "border-neutral-300"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onSave(name, color)}
          disabled={saving || !name.trim()}
          className="rounded-lg bg-black text-white px-3 py-1.5 text-xs font-medium hover:bg-neutral-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        <button
          onClick={onCancel}
          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
