"use client";

import { useState, useTransition } from "react";
import {
  Mail,
  Megaphone,
  CalendarCheck,
  Send,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { sendCustomEmail, sendAnnouncementToAll, sendEventReminder } from "./actions";
import type { AdminSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-lg font-bold text-brand-text">Email</h1>
        <p className="text-sm text-brand-muted">
          Send emails to team members from the admin panel
        </p>
      </div>

      <Tabs defaultValue="compose">
        <TabsList className="mb-6 w-full">
          <TabsTrigger value="compose" className="flex-1 gap-2">
            <Mail className="h-4 w-4" />
            <span className="hidden sm:inline">Compose</span>
          </TabsTrigger>
          <TabsTrigger value="announcement" className="flex-1 gap-2">
            <Megaphone className="h-4 w-4" />
            <span className="hidden sm:inline">Announcement</span>
          </TabsTrigger>
          <TabsTrigger value="event-reminder" className="flex-1 gap-2">
            <CalendarCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Event Reminder</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose">
          <ComposeTab members={members} />
        </TabsContent>
        <TabsContent value="announcement">
          <AnnouncementTab memberCount={members.length} />
        </TabsContent>
        <TabsContent value="event-reminder">
          <EventReminderTab members={members} events={events} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RecipientSelector({
  members,
  selectedIds,
  onToggle,
  onSelectAll,
  onClearAll,
}: {
  members: Member[];
  selectedIds: string[];
  onToggle: (userId: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="mb-3 flex items-center justify-between">
          <Label>Recipients ({selectedIds.length} selected)</Label>
          <div className="flex gap-2">
            <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={onSelectAll}>
              Select all
            </Button>
            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-brand-muted" onClick={onClearAll}>
              Clear
            </Button>
          </div>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <Input
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="max-h-48 space-y-1 overflow-y-auto">
          {filtered.map((m) => (
            <label
              key={m.userId}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-brand-bg"
            >
              <Checkbox
                checked={selectedIds.includes(m.userId)}
                onCheckedChange={() => onToggle(m.userId)}
              />
              <span className="flex-1 text-sm text-brand-text">{m.name}</span>
              <Badge variant="outline" className="text-[11px]">
                {m.role.replace(/_/g, " ")}
              </Badge>
            </label>
          ))}
          {filtered.length === 0 && (
            <p className="py-4 text-center text-sm text-brand-muted">
              No members found
            </p>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-brand-border pt-3">
            {selectedIds.slice(0, 8).map((id) => {
              const m = members.find((mem) => mem.userId === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-cyan/10 px-2.5 py-1 text-xs text-brand-cyan"
                >
                  {m?.name ?? "Unknown"}
                  <button type="button" onClick={() => onToggle(id)}>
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
      </CardContent>
    </Card>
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

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSend() {
    startTransition(async () => {
      const res = await sendCustomEmail({
        to: selectedIds,
        subject,
        body,
        ctaLabel: ctaLabel || undefined,
        ctaUrl: ctaUrl || undefined,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `Sent to ${res.sent} recipient${res.sent !== 1 ? "s" : ""}${res.failed ? `, ${res.failed} failed` : ""}`
        );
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
      <RecipientSelector
        members={members}
        selectedIds={selectedIds}
        onToggle={toggleMember}
        onSelectAll={() => setSelectedIds(members.map((m) => m.userId))}
        onClearAll={() => setSelectedIds([])}
      />

      <div className="space-y-2">
        <Label htmlFor="compose-subject">Subject</Label>
        <Input
          id="compose-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="compose-body">Body</Label>
        <Textarea
          id="compose-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your email content here..."
          rows={8}
        />
        <p className="text-xs text-brand-muted">
          Use line breaks to separate paragraphs. Each line becomes a paragraph
          in the email.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cta-label">
            Button Label{" "}
            <span className="font-normal text-brand-muted">(optional)</span>
          </Label>
          <Input
            id="cta-label"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="e.g. View Details"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cta-url">
            Button URL{" "}
            <span className="font-normal text-brand-muted">(optional)</span>
          </Label>
          <Input
            id="cta-url"
            type="url"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>
      </div>

      <Button
        onClick={handleSend}
        disabled={isPending || !selectedIds.length || !subject.trim() || !body.trim()}
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isPending ? "Sending..." : "Send Email"}
      </Button>
    </div>
  );
}

// ─── Announcement Tab ──────────────────────────────────────────
function AnnouncementTab({ memberCount }: { memberCount: number }) {
  const [isPending, startTransition] = useTransition();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleSend() {
    setConfirmOpen(false);
    startTransition(async () => {
      const res = await sendAnnouncementToAll({ subject, body });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Announcement sent to ${res.sent} of ${res.total} members`);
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

      <div className="space-y-2">
        <Label htmlFor="announce-subject">Subject</Label>
        <Input
          id="announce-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Announcement subject..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="announce-body">Message</Label>
        <Textarea
          id="announce-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your announcement..."
          rows={8}
        />
      </div>

      <Button
        variant="warning"
        onClick={() => setConfirmOpen(true)}
        disabled={isPending || !subject.trim() || !body.trim()}
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Megaphone className="h-4 w-4" />
        )}
        {isPending ? "Sending..." : "Send to All Members"}
      </Button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send announcement?</AlertDialogTitle>
            <AlertDialogDescription>
              This will send an email to all {memberCount} active team members.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSend} disabled={isPending}>
              {isPending ? "Sending..." : "Send Announcement"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSend() {
    startTransition(async () => {
      const res = await sendEventReminder({
        eventId: selectedEventId,
        recipientIds: selectedIds,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Reminder sent to ${res.sent} of ${res.total} recipients`);
        setSelectedIds([]);
      }
    });
  }

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Select Event</Label>
        <Select value={selectedEventId} onValueChange={setSelectedEventId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose an event..." />
          </SelectTrigger>
          <SelectContent>
            {events.map((event) => (
              <SelectItem key={event.id} value={event.id}>
                {event.title} —{" "}
                {new Date(event.starts_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedEvent && (
        <Card className="border-brand-cyan/20 bg-brand-cyan/5">
          <CardContent className="py-3">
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
          </CardContent>
        </Card>
      )}

      <RecipientSelector
        members={members}
        selectedIds={selectedIds}
        onToggle={toggleMember}
        onSelectAll={() => setSelectedIds(members.map((m) => m.userId))}
        onClearAll={() => setSelectedIds([])}
      />

      <Button
        onClick={handleSend}
        disabled={isPending || !selectedEventId || !selectedIds.length}
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CalendarCheck className="h-4 w-4" />
        )}
        {isPending ? "Sending..." : "Send Reminder"}
      </Button>
    </div>
  );
}
