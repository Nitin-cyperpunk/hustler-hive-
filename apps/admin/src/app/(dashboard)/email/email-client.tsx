"use client";

import { useState, useTransition } from "react";
import {
  Mail,
  Megaphone,
  CalendarCheck,
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { sendCustomEmail, sendAnnouncementToAll, sendEventReminder } from "./actions";
import type { AdminSession } from "@/lib/auth";

type Tab = "compose" | "announcement" | "event-reminder";

interface Member {
  userId: string;
  name: string;
  role: string;
  department: string | null;
}

interface Event {
  id: string;
  title: string;
  starts_at: string;
  location_name: string | null;
}

export function EmailClient({
  session,
  members,
  events,
}: {
  session: AdminSession;
  members: Member[];
  events: Event[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>("compose");

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "compose", label: "Compose", icon: <Mail className="h-4 w-4" /> },
    { id: "announcement", label: "Announcement", icon: <Megaphone className="h-4 w-4" /> },
    { id: "event-reminder", label: "Event Reminder", icon: <CalendarCheck className="h-4 w-4" /> },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-lg font-bold text-brand-text">Email</h1>
        <p className="text-sm text-brand-muted">
          Send emails to team members from the admin panel
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg border border-brand-border bg-brand-bg p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-brand-surface text-brand-text"
                : "text-brand-muted hover:text-brand-text"
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === "compose" && <ComposeTab members={members} />}
      {activeTab === "announcement" && <AnnouncementTab memberCount={members.length} />}
      {activeTab === "event-reminder" && (
        <EventReminderTab members={members} events={events} />
      )}
    </div>
  );
}

// ─── Compose Tab ───────────────────────────────────────────────
function ComposeTab({ members }: { members: Member[] }) {
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [search, setSearch] = useState("");

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase())
  );

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function selectAll() {
    setSelectedIds(members.map((m) => m.userId));
  }

  function clearAll() {
    setSelectedIds([]);
  }

  function handleSend() {
    setResult(null);
    startTransition(async () => {
      const res = await sendCustomEmail({
        to: selectedIds,
        subject,
        body,
        ctaLabel: ctaLabel || undefined,
        ctaUrl: ctaUrl || undefined,
      });
      if (res.error) {
        setResult({ type: "error", message: res.error });
      } else {
        setResult({
          type: "success",
          message: `Sent to ${res.sent} recipient${res.sent !== 1 ? "s" : ""}${res.failed ? `, ${res.failed} failed` : ""}.`,
        });
        setSubject("");
        setBody("");
        setCtaLabel("");
        setCtaUrl("");
        setSelectedIds([]);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Recipient Selector */}
      <div className="rounded-lg border border-brand-border bg-brand-surface/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-medium text-brand-text">
            Recipients ({selectedIds.length} selected)
          </label>
          <div className="flex gap-2">
            <button
              onClick={selectAll}
              className="text-xs text-brand-cyan hover:underline"
            >
              Select all
            </button>
            <button
              onClick={clearAll}
              className="text-xs text-brand-muted hover:underline"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-brand-border bg-brand-bg py-2 pl-9 pr-3 text-sm text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
          />
        </div>

        <div className="max-h-48 space-y-1 overflow-y-auto">
          {filtered.map((m) => (
            <label
              key={m.userId}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-brand-bg"
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(m.userId)}
                onChange={() => toggleMember(m.userId)}
                className="h-4 w-4 rounded border-brand-border accent-brand-cyan"
              />
              <span className="flex-1 text-sm text-brand-text">{m.name}</span>
              <span className="rounded-full bg-brand-bg px-2 py-0.5 text-[11px] text-brand-muted">
                {m.role.replace(/_/g, " ")}
              </span>
            </label>
          ))}
          {filtered.length === 0 && (
            <p className="py-4 text-center text-sm text-brand-muted">
              No members found
            </p>
          )}
        </div>

        {/* Selected pills */}
        {selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-brand-border pt-3">
            {selectedIds.slice(0, 8).map((id) => {
              const m = members.find((m) => m.userId === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-cyan/10 px-2.5 py-1 text-xs text-brand-cyan"
                >
                  {m?.name ?? "Unknown"}
                  <button onClick={() => toggleMember(id)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
            {selectedIds.length > 8 && (
              <span className="inline-flex items-center rounded-full bg-brand-border px-2.5 py-1 text-xs text-brand-muted">
                +{selectedIds.length - 8} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Subject */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-brand-text">
          Subject
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject..."
          className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-2.5 text-sm text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
        />
      </div>

      {/* Body */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-brand-text">
          Body
        </label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your email content here..."
          rows={8}
          className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-3 text-sm leading-relaxed text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
        />
        <p className="mt-1 text-xs text-brand-muted">
          Use line breaks to separate paragraphs. Each line becomes a paragraph
          in the email.
        </p>
      </div>

      {/* Optional CTA */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-brand-text">
            Button Label{" "}
            <span className="font-normal text-brand-muted">(optional)</span>
          </label>
          <input
            type="text"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="e.g. View Details"
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-2.5 text-sm text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-brand-text">
            Button URL{" "}
            <span className="font-normal text-brand-muted">(optional)</span>
          </label>
          <input
            type="url"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-2.5 text-sm text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
          />
        </div>
      </div>

      {result && <StatusBanner type={result.type} message={result.message} />}

      <button
        onClick={handleSend}
        disabled={isPending || !selectedIds.length || !subject.trim() || !body.trim()}
        className="inline-flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-semibold text-brand-bg transition-all hover:shadow-lg hover:shadow-brand-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isPending ? "Sending..." : "Send Email"}
      </button>
    </div>
  );
}

// ─── Announcement Tab ──────────────────────────────────────────
function AnnouncementTab({ memberCount }: { memberCount: number }) {
  const [isPending, startTransition] = useTransition();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleSend() {
    setResult(null);
    setConfirmOpen(false);
    startTransition(async () => {
      const res = await sendAnnouncementToAll({ subject, body });
      if (res.error) {
        setResult({ type: "error", message: res.error });
      } else {
        setResult({
          type: "success",
          message: `Announcement sent to ${res.sent} of ${res.total} members.`,
        });
        setSubject("");
        setBody("");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-lg border border-brand-yellow/20 bg-brand-yellow/5 px-4 py-3">
        <Megaphone className="h-5 w-5 flex-shrink-0 text-brand-yellow" />
        <p className="text-sm text-brand-muted">
          This will send an announcement to{" "}
          <strong className="text-brand-text">
            all {memberCount} active team members
          </strong>
          .
        </p>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-brand-text">
          Subject
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Announcement subject..."
          className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-2.5 text-sm text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-brand-text">
          Message
        </label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your announcement..."
          rows={8}
          className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-3 text-sm leading-relaxed text-brand-text placeholder:text-brand-muted/50 focus:border-brand-cyan/50 focus:outline-none"
        />
      </div>

      {result && <StatusBanner type={result.type} message={result.message} />}

      {!confirmOpen ? (
        <button
          onClick={() => setConfirmOpen(true)}
          disabled={isPending || !subject.trim() || !body.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-yellow px-5 py-2.5 text-sm font-semibold text-brand-bg transition-all hover:shadow-lg hover:shadow-brand-yellow/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Megaphone className="h-4 w-4" />
          Send to All Members
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-brand-yellow/30 bg-brand-yellow/10 px-4 py-3">
          <p className="flex-1 text-sm text-brand-text">
            Send this announcement to all {memberCount} members?
          </p>
          <button
            onClick={() => setConfirmOpen(false)}
            className="rounded-md px-3 py-1.5 text-sm text-brand-muted hover:text-brand-text"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-md bg-brand-yellow px-4 py-1.5 text-sm font-semibold text-brand-bg"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Confirm
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Event Reminder Tab ────────────────────────────────────────
function EventReminderTab({
  members,
  events,
}: {
  members: Member[];
  events: Event[];
}) {
  const [isPending, startTransition] = useTransition();
  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function selectAll() {
    setSelectedIds(members.map((m) => m.userId));
  }

  function clearAll() {
    setSelectedIds([]);
  }

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSend() {
    setResult(null);
    startTransition(async () => {
      const res = await sendEventReminder({
        eventId: selectedEventId,
        recipientIds: selectedIds,
      });
      if (res.error) {
        setResult({ type: "error", message: res.error });
      } else {
        setResult({
          type: "success",
          message: `Reminder sent to ${res.sent} of ${res.total} recipients.`,
        });
        setSelectedIds([]);
      }
    });
  }

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div className="space-y-6">
      {/* Event selector */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-brand-text">
          Select Event
        </label>
        <select
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="w-full rounded-lg border border-brand-border bg-brand-bg px-4 py-2.5 text-sm text-brand-text focus:border-brand-cyan/50 focus:outline-none"
        >
          <option value="">Choose an event...</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title} —{" "}
              {new Date(event.starts_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </option>
          ))}
        </select>
      </div>

      {selectedEvent && (
        <div className="rounded-lg border border-brand-cyan/20 bg-brand-cyan/5 px-4 py-3">
          <p className="text-sm font-medium text-brand-text">
            {selectedEvent.title}
          </p>
          <p className="mt-1 text-xs text-brand-muted">
            {new Date(selectedEvent.starts_at).toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            {selectedEvent.location_name && ` · ${selectedEvent.location_name}`}
          </p>
        </div>
      )}

      {/* Recipient Selector */}
      <div className="rounded-lg border border-brand-border bg-brand-surface/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-medium text-brand-text">
            Send to ({selectedIds.length} selected)
          </label>
          <div className="flex gap-2">
            <button
              onClick={selectAll}
              className="text-xs text-brand-cyan hover:underline"
            >
              Select all
            </button>
            <button
              onClick={clearAll}
              className="text-xs text-brand-muted hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {members.map((m) => (
            <label
              key={m.userId}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-brand-bg"
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(m.userId)}
                onChange={() => toggleMember(m.userId)}
                className="h-4 w-4 rounded border-brand-border accent-brand-cyan"
              />
              <span className="flex-1 text-sm text-brand-text">{m.name}</span>
              <span className="rounded-full bg-brand-bg px-2 py-0.5 text-[11px] text-brand-muted">
                {m.role.replace(/_/g, " ")}
              </span>
            </label>
          ))}
        </div>
      </div>

      {result && <StatusBanner type={result.type} message={result.message} />}

      <button
        onClick={handleSend}
        disabled={isPending || !selectedEventId || !selectedIds.length}
        className="inline-flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-semibold text-brand-bg transition-all hover:shadow-lg hover:shadow-brand-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CalendarCheck className="h-4 w-4" />
        )}
        {isPending ? "Sending..." : "Send Reminder"}
      </button>
    </div>
  );
}

// ─── Shared Components ─────────────────────────────────────────
function StatusBanner({
  type,
  message,
}: {
  type: "success" | "error";
  message: string;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${
        type === "success"
          ? "border border-brand-success/20 bg-brand-success/10 text-brand-success"
          : "border border-brand-error/20 bg-brand-error/10 text-brand-error"
      }`}
    >
      {type === "success" ? (
        <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
      ) : (
        <AlertCircle className="h-4 w-4 flex-shrink-0" />
      )}
      {message}
    </div>
  );
}
