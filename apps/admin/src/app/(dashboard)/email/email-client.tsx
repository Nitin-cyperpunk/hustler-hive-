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
  Eye,
  Clock3,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { sendCustomEmail, sendAnnouncementToAll, sendEventReminder, sendTestEmail } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TablePagination } from "@/components/table-pagination";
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
  email: string;
  role: string;
  department: string | null;
}

interface Event {
  id: string;
  title: string;
  starts_at: string;
  location_name: string | null;
}

interface EmailHistoryEntry {
  id: string;
  createdAt: string;
  subject: string;
  recipient: string;
  category: string;
  status: "accepted" | "failed";
  messageId: string | null;
  failureReason: string | null;
}

export function EmailClient({
  members,
  events,
  history,
  historyPagination,
  canSendManual,
}: {
  members: Member[];
  events: Event[];
  history: EmailHistoryEntry[];
  historyPagination: { page: number; pageSize: number; total: number };
  canSendManual: boolean;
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
          <TabsTrigger value="history" className="flex-1 gap-2">
            <Clock3 className="h-4 w-4" />
            <span className="hidden sm:inline">History</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose">
          <ComposeTab members={members} canSendManual={canSendManual} />
        </TabsContent>
        <TabsContent value="announcement">
          <AnnouncementTab memberCount={members.length} />
        </TabsContent>
        <TabsContent value="event-reminder">
          <EventReminderTab members={members} events={events} />
        </TabsContent>
        <TabsContent value="history"><EmailHistory entries={history} pagination={historyPagination} /></TabsContent>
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
  onSelectAll: (userIds: string[]) => void;
  onClearAll: () => void;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase()) ||
      (m.department ?? "").toLowerCase().includes(search.toLowerCase())
  );
  const filteredByRole = filtered.filter((member) => roleFilter === "all" || member.role === roleFilter);
  const visibleMembers = filteredByRole.filter((member) => departmentFilter === "all" || member.department === departmentFilter);
  const roles = [...new Set(members.map((member) => member.role))].sort();
  const departments = [...new Set(members.map((member) => member.department).filter((value): value is string => !!value))].sort();

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="mb-3 flex items-center justify-between">
          <Label>Select Team Members ({selectedIds.length} selected)</Label>
          <div className="flex gap-2">
            <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => onSelectAll(visibleMembers.map((member) => member.userId))}>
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

        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger aria-label="Filter by role"><SelectValue placeholder="All roles" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All roles</SelectItem>{roles.map((role) => <SelectItem key={role} value={role}>{role.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger aria-label="Filter by department"><SelectValue placeholder="All departments" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All departments</SelectItem>{departments.map((department) => <SelectItem key={department} value={department}>{department.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" className="w-full justify-between">
              {selectedIds.length ? `${selectedIds.length} team member${selectedIds.length === 1 ? "" : "s"} selected` : "Choose team members"}
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-2">
            <DropdownMenuLabel className="px-2">Active team members</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <Input
              aria-label="Search team members by name or email"
              placeholder="Search name or email…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              className="mb-2 h-8"
            />
            <div className="max-h-60 overflow-y-auto">
              {visibleMembers.map((m) => (
                <DropdownMenuCheckboxItem
                  key={m.userId}
                  checked={selectedIds.includes(m.userId)}
                  onSelect={(event) => event.preventDefault()}
                  onCheckedChange={() => onToggle(m.userId)}
                  className="items-start py-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{m.name}</span>
                    <span className="block truncate text-xs text-brand-muted">{m.email}</span>
                    <span className="block truncate text-[11px] text-brand-muted">{m.role.replace(/_/g, " ")}{m.department ? ` · ${m.department.replace(/_/g, " ")}` : ""}</span>
                  </span>
                </DropdownMenuCheckboxItem>
              ))}
              {visibleMembers.length === 0 && <p className="px-2 py-4 text-center text-sm text-brand-muted">No members found</p>}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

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
function ComposeTab({ members, canSendManual }: { members: Member[]; canSendManual: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [manualRecipients, setManualRecipients] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSend() {
    const manualEmails = manualRecipients.split(/[\s,;]+/).map((email) => email.trim()).filter(Boolean);
    startTransition(async () => {
      const res = await sendCustomEmail({
        to: selectedIds,
        manualRecipients: manualEmails,
        subject,
        body,
        ctaLabel: ctaLabel || undefined,
        ctaUrl: ctaUrl || undefined,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        if (res.failed) toast.warning(`Resend accepted ${res.sent} email${res.sent !== 1 ? "s" : ""}; ${res.failed} failed. See History for details.`);
        else toast.success(`Resend accepted ${res.sent} email${res.sent !== 1 ? "s" : ""}. Delivery is not confirmed until the provider reports it.`);
        setSubject("");
        setBody("");
        setCtaLabel("");
        setCtaUrl("");
        setSelectedIds([]);
      }
    });
  }

  function handleTestSend() {
    startTransition(async () => {
      const result = await sendTestEmail({ subject, body });
      if (result.error) toast.error(result.error);
      else toast.success("Resend accepted the test email to your signed-in address.");
    });
  }

  return (
    <div className="space-y-6">
      <RecipientSelector
        members={members}
        selectedIds={selectedIds}
        onToggle={toggleMember}
        onSelectAll={(ids) => setSelectedIds(ids)}
        onClearAll={() => setSelectedIds([])}
      />

      {canSendManual && <div className="space-y-2">
        <Label htmlFor="manual-email-recipients">Additional email addresses (Super Admin)</Label>
        <Textarea id="manual-email-recipients" value={manualRecipients} onChange={(event) => setManualRecipients(event.target.value)} placeholder="name@example.com, another@example.com" rows={2} />
        <p className="text-xs text-brand-muted">Separate addresses with commas, spaces, or new lines. A maximum of 100 recipients applies across selected members and addresses.</p>
      </div>}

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

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" type="button" onClick={() => setPreviewOpen(true)} disabled={!subject.trim() || !body.trim()}><Eye className="h-4 w-4" />Preview</Button>
        <Button variant="outline" type="button" onClick={handleTestSend} disabled={isPending || !subject.trim() || !body.trim()}>{isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send test to me</Button>
        <Button type="button" onClick={handleSend} disabled={isPending || (!selectedIds.length && !manualRecipients.trim()) || !subject.trim() || !body.trim()}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {isPending ? "Sending..." : "Send Email"}
        </Button>
      </div>
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{subject || "Email preview"}</DialogTitle><DialogDescription>This preview shows the content that will be sent.</DialogDescription></DialogHeader>
          <div className="max-h-[55vh] space-y-3 overflow-y-auto rounded-lg border border-brand-border bg-brand-bg p-4 text-sm text-brand-text">
            {body.split("\n").filter((line) => line.trim()).map((line, index) => <p key={index}>{line}</p>)}
            {ctaLabel && ctaUrl && <p className="font-medium text-brand-cyan">{ctaLabel} — {ctaUrl}</p>}
          </div>
        </DialogContent>
      </Dialog>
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
        if (res.failed) toast.warning(`Resend accepted ${res.sent} of ${res.total}; ${res.failed} failed. See History for details.`);
        else toast.success(`Resend accepted the announcement for ${res.sent} members. Delivery is not confirmed until the provider reports it.`);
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
        if (res.failed) toast.warning(`Resend accepted ${res.sent} of ${res.total}; ${res.failed} failed. See History for details.`);
        else toast.success(`Resend accepted the reminder for ${res.sent} recipients. Delivery is not confirmed until the provider reports it.`);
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
        onSelectAll={(ids) => setSelectedIds(ids)}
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

function EmailHistory({ entries, pagination }: { entries: EmailHistoryEntry[]; pagination: { page: number; pageSize: number; total: number } }) {
  if (entries.length === 0) {
    return <Card><CardContent className="py-10 text-center text-sm text-brand-muted">No individual email attempts are recorded yet.</CardContent></Card>;
  }

  return <Card className="overflow-hidden"><div className="overflow-x-auto">
    <Table>
      <TableHeader><TableRow><TableHead>Subject</TableHead><TableHead>Recipient</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Time</TableHead></TableRow></TableHeader>
      <TableBody>{entries.map((entry) => <TableRow key={entry.id}>
        <TableCell className="min-w-48 font-medium text-brand-text">{entry.subject}{entry.failureReason && <p className="mt-1 max-w-xs text-xs font-normal text-brand-error">{entry.failureReason}</p>}{entry.messageId && <p className="mt-1 max-w-xs truncate text-[11px] text-brand-muted">Resend ID: {entry.messageId}</p>}</TableCell>
        <TableCell className="min-w-48 text-sm text-brand-muted">{entry.recipient}</TableCell>
        <TableCell className="text-sm capitalize text-brand-muted">{entry.category.replace(/_/g, " ")}</TableCell>
        <TableCell><Badge variant={entry.status === "accepted" ? "secondary" : "destructive"}>{entry.status === "accepted" ? "Accepted by Resend" : "Failed"}</Badge></TableCell>
        <TableCell className="whitespace-nowrap text-xs text-brand-muted">{new Date(entry.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
      </TableRow>)}</TableBody>
    </Table>
  </div><TablePagination basePath="/email" page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} /></Card>;
}
