"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  UserPlus,
  Shield,
  ShieldCheck,
  Users,
  User,
  MoreHorizontal,
  Mail,
  Clock,
  Ban,
  RotateCcw,
  Search,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { AdminSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  inviteTeamMember,
  resetAndResendInvitation,
  revokeInvitation,
  removeUnfinishedInvite,
  changeTeamMemberRole,
  deactivateTeamMember,
  reactivateTeamMember,
  permanentlyDeleteTeamMember,
} from "./actions";

interface TeamMember {
  userId: string;
  role: string;
  status: string;
  department: string | null;
  createdAt: string;
  fullName: string;
  email: string | null;
  avatarUrl: string | null;
}

interface Invitation {
  id: string;
  email: string;
  role: string;
  department: string | null;
  full_name: string;
  status: string;
  expires_at: string;
  created_at: string;
  activation_started_at: string | null;
  accepted_by: string | null;
}

const ROLE_META: Record<string, { label: string; icon: typeof Shield; color: string }> = {
  super_admin: { label: "Super Admin", icon: ShieldCheck, color: "text-amber-400" },
  admin: { label: "Admin", icon: Shield, color: "text-brand-cyan" },
  operations: { label: "Operations", icon: Users, color: "text-blue-400" },
  social_media: { label: "Social Media", icon: Users, color: "text-pink-400" },
  creative: { label: "Creative", icon: Users, color: "text-purple-400" },
  logistics: { label: "Logistics", icon: Users, color: "text-orange-400" },
  volunteer: { label: "Volunteer", icon: Users, color: "text-green-400" },
  member: { label: "Member", icon: User, color: "text-brand-muted" },
};

const DEPT_LABELS: Record<string, string> = {
  operations: "Operations",
  social_media: "Social Media",
  creative: "Creative",
  logistics: "Logistics",
  general: "General",
};

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  invited: "secondary",
  deactivated: "destructive",
};

const ROLE_LEVELS: Record<string, number> = {
  member: 0,
  volunteer: 1,
  logistics: 2,
  creative: 2,
  social_media: 2,
  operations: 3,
  admin: 4,
  super_admin: 5,
};

function getAssignableRoles(actorRole: string): string[] {
  const actorLevel = ROLE_LEVELS[actorRole] ?? 0;
  return Object.entries(ROLE_LEVELS)
    .filter(([role, level]) => level < actorLevel && role !== "super_admin")
    .sort((a, b) => b[1] - a[1])
    .map(([role]) => role);
}

function RoleBadge({ role }: { role: string }) {
  const meta = ROLE_META[role] ?? ROLE_META.member;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${meta.color}`}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

export function TeamClient({
  session,
  members,
  invitations,
}: {
  session: AdminSession;
  members: TeamMember[];
  invitations: Invitation[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [roleChangeTarget, setRoleChangeTarget] = useState<TeamMember | null>(null);
  const [newRole, setNewRole] = useState("");
  const [deactivateTarget, setDeactivateTarget] = useState<TeamMember | null>(null);
  const [reactivateTarget, setReactivateTarget] = useState<TeamMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const [resendTarget, setResendTarget] = useState<Invitation | null>(null);
  const [resetTarget, setResetTarget] = useState<Invitation | null>(null);

  const canInvite = session.permissions.includes("users.invite");
  const canChangeRole = session.permissions.includes("users.update_role");
  const canDeactivate = session.permissions.includes("users.deactivate");
  const canPermanentlyDelete = session.role === "super_admin";

  const assignableRoles = getAssignableRoles(session.role);

  const filteredMembers = members.filter((m) => {
    const matchesSearch =
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      (m.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
      m.userId.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const pendingInvitations = invitations.filter((i) => i.status === "pending");

  function handleInvite(formData: FormData) {
    startTransition(async () => {
      const result = await inviteTeamMember(formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Invitation sent successfully");
        setInviteOpen(false);
        router.refresh();
      }
    });
  }

  function handleResend() {
    if (!resendTarget) return;
    startTransition(async () => {
      const result = await resetAndResendInvitation(resendTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Unfinished account reset and a fresh invitation was sent");
        setResendTarget(null);
        router.refresh();
      }
    });
  }

  function handleRoleChange() {
    if (!roleChangeTarget || !newRole) return;
    startTransition(async () => {
      const result = await changeTeamMemberRole(roleChangeTarget.userId, newRole);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Role updated");
        setRoleChangeTarget(null);
        setNewRole("");
        router.refresh();
      }
    });
  }

  function handleDeactivate() {
    if (!deactivateTarget) return;
    startTransition(async () => {
      const result = await deactivateTeamMember(deactivateTarget.userId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Member deactivated");
        setDeactivateTarget(null);
        router.refresh();
      }
    });
  }

  function handleReactivate() {
    if (!reactivateTarget) return;
    startTransition(async () => {
      const result = await reactivateTeamMember(reactivateTarget.userId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Member reactivated");
        setReactivateTarget(null);
        router.refresh();
      }
    });
  }

  function handlePermanentDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await permanentlyDeleteTeamMember(deleteTarget.userId);
      if (result.error) {
        toast.error(result.error);
      } else {
        if (result.warning) toast.warning(result.warning);
        else toast.success(`${deleteTarget.fullName} was permanently deleted`);
        setDeleteTarget(null);
        router.refresh();
      }
    });
  }

  function handleRevoke() {
    if (!revokeTarget) return;
    startTransition(async () => {
      const result = await revokeInvitation(revokeTarget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Invitation revoked");
        setRevokeTarget(null);
        router.refresh();
      }
    });
  }

  function handleResetInvite() {
    if (!resetTarget) return;
    startTransition(async () => {
      const result = await removeUnfinishedInvite(resetTarget.id);
      if (result.error) toast.error(result.error);
      else {
        toast.success("Unfinished account removed. You can now send a fresh invitation to this email.");
        setResetTarget(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-brand-text">Team Management</h1>
          <p className="text-sm text-brand-muted">
            Manage team members, roles, and invitations.
          </p>
        </div>
        {canInvite && (
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Invite Member
          </Button>
        )}
      </div>

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">
            Team Members ({members.length})
          </TabsTrigger>
          <TabsTrigger value="invitations">
            Invitations ({pendingInvitations.length})
          </TabsTrigger>
        </TabsList>

        {/* Members tab */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
              <Input
                placeholder="Search by name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                <SelectItem value="super_admin">Super Admin</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="operations">Operations</SelectItem>
                <SelectItem value="social_media">Social Media</SelectItem>
                <SelectItem value="creative">Creative</SelectItem>
                <SelectItem value="logistics">Logistics</SelectItem>
                <SelectItem value="volunteer">Volunteer</SelectItem>
                <SelectItem value="member">Member</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-brand-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Joined</TableHead>
                  <TableHead className="w-[60px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-brand-muted">
                      No team members found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow key={member.userId}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-cyan/10 text-xs font-bold text-brand-cyan">
                            {member.fullName[0]?.toUpperCase() ?? "?"}
                          </div>
                          <div>
                            <p className="font-medium text-brand-text">
                              {member.fullName}
                              {member.userId === session.userId && (
                                <span className="ml-2 text-xs text-brand-muted">(you)</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={member.role} />
                      </TableCell>
                      <TableCell className="hidden text-sm text-brand-muted md:table-cell">
                        {member.department ? DEPT_LABELS[member.department] ?? member.department : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[member.status] ?? "outline"}>
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-sm text-brand-muted md:table-cell">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {member.userId !== session.userId &&
                          ((member.role !== "super_admin" && (canChangeRole || canDeactivate)) || canPermanentlyDelete) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {canChangeRole && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setRoleChangeTarget(member);
                                      setNewRole(member.role);
                                    }}
                                  >
                                    <Shield className="mr-2 h-4 w-4" />
                                    Change role
                                  </DropdownMenuItem>
                                )}
                                {canDeactivate && member.status === "active" && (
                                  <DropdownMenuItem
                                    onClick={() => setDeactivateTarget(member)}
                                    className="text-red-400"
                                  >
                                    <Ban className="mr-2 h-4 w-4" />
                                    Deactivate
                                  </DropdownMenuItem>
                                )}
                                {canDeactivate && member.status === "deactivated" && (
                                  <DropdownMenuItem
                                    onClick={() => setReactivateTarget(member)}
                                  >
                                    <RotateCcw className="mr-2 h-4 w-4" />
                                    Reactivate
                                  </DropdownMenuItem>
                                )}
                                {canPermanentlyDelete && (
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTarget(member)}
                                    className="text-red-400 focus:text-red-400"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Permanently delete
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Invitations tab */}
        <TabsContent value="invitations" className="space-y-4">
          <div className="rounded-lg border border-brand-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Expires</TableHead>
                  <TableHead className="w-[100px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-brand-muted">
                      No invitations yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  invitations.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.full_name}</TableCell>
                      <TableCell className="text-sm text-brand-muted">{inv.email}</TableCell>
                      <TableCell>
                        <RoleBadge role={inv.role} />
                      </TableCell>
                      <TableCell className="hidden text-sm text-brand-muted md:table-cell">
                        {inv.department ? DEPT_LABELS[inv.department] ?? inv.department : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            inv.status === "pending"
                              ? "secondary"
                              : inv.status === "accepted"
                                ? "default"
                                : "destructive"
                          }
                        >
                          {inv.status === "pending" && <Clock className="mr-1 h-3 w-3" />}
                          {inv.status === "accepted" && <Mail className="mr-1 h-3 w-3" />}
                          {inv.status === "accepted"
                            ? "Activated"
                            : inv.status === "pending" && inv.activation_started_at
                              ? "Link accepted · setup pending"
                              : inv.status === "pending"
                                ? "Invitation sent"
                                : inv.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-sm text-brand-muted md:table-cell">
                        {new Date(inv.expires_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {inv.status === "pending" && canInvite && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-brand-muted hover:text-brand-cyan"
                              onClick={() => setResendTarget(inv)}
                              title="Reset unfinished invite and send a fresh invitation"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRevokeTarget(inv)}
                              className="text-red-400 hover:text-red-300"
                            >
                              Revoke
                            </Button>
                            {inv.accepted_by && (
                              <Button variant="ghost" size="sm" onClick={() => setResetTarget(inv)} className="text-amber-400 hover:text-amber-300">
                                Reset
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Send an invitation to join the Hustlers Hive team. They will receive
              an email to set up their account.
            </DialogDescription>
          </DialogHeader>
          <form action={handleInvite} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name *</Label>
              <Input id="full_name" name="full_name" required placeholder="Jane Doe" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" name="email" type="email" required placeholder="jane@example.com" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select name="role" defaultValue={assignableRoles[0] ?? "volunteer"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableRoles.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_META[r]?.label ?? r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Select name="department" defaultValue="">
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operations">Operations</SelectItem>
                    <SelectItem value="social_media">Social Media</SelectItem>
                    <SelectItem value="creative">Creative</SelectItem>
                    <SelectItem value="logistics">Logistics</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Personal Message (optional)</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder="Add a personal note to the invitation..."
                maxLength={500}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Sending..." : "Send Invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Role change dialog */}
      <Dialog
        open={!!roleChangeTarget}
        onOpenChange={(open) => { if (!open) setRoleChangeTarget(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Role</DialogTitle>
            <DialogDescription>
              Change the role for {roleChangeTarget?.fullName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>New Role</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_META[r]?.label ?? r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleChangeTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleRoleChange} disabled={isPending}>
              {isPending ? "Updating..." : "Update Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate confirmation */}
      <AlertDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => { if (!open) setDeactivateTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will revoke {deactivateTarget?.fullName}&apos;s access to the admin
              dashboard. They can be reactivated later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-red-600 hover:bg-red-700"
            >
              {isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!resetTarget} onOpenChange={(open) => { if (!open) setResetTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove unfinished invited account?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the unactivated Auth account for {resetTarget?.email} and closes this invitation. You can then send a fresh invitation to the same email. Active accounts cannot be removed here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetInvite} disabled={isPending}>Remove unfinished account</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reactivate confirmation */}
      <AlertDialog
        open={!!reactivateTarget}
        onOpenChange={(open) => { if (!open) setReactivateTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reactivate team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore {reactivateTarget?.fullName}&apos;s access to the admin
              dashboard with their current role.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReactivate}>
              {isPending ? "Reactivating..." : "Reactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !isPending) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently delete this user?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>This permanently removes the Auth account and team membership. Historical records such as tasks, events, expenses, certificates, and audit entries will be retained with the user reference cleared where needed.</p>
                <div className="rounded-md border border-brand-border bg-brand-bg/50 p-3 text-sm text-brand-text">
                  <p><strong>Name:</strong> {deleteTarget?.fullName}</p>
                  <p><strong>Email:</strong> {deleteTarget?.email ?? "Email unavailable"}</p>
                  <p><strong>Role:</strong> {ROLE_META[deleteTarget?.role ?? ""]?.label ?? deleteTarget?.role}</p>
                  <p><strong>Department:</strong> {deleteTarget?.department ? DEPT_LABELS[deleteTarget.department] ?? deleteTarget.department : "—"}</p>
                </div>
                <p className="font-medium text-red-400">This cannot be undone.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePermanentDelete} disabled={isPending} className="bg-red-600 hover:bg-red-700">
              {isPending ? "Deleting..." : "Permanently delete user"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Revoke invitation confirmation */}
      <AlertDialog
        open={!!revokeTarget}
        onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the pending invitation for {revokeTarget?.email}. They
              will not be able to join the team using this invitation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevoke}
              className="bg-red-600 hover:bg-red-700"
            >
              {isPending ? "Revoking..." : "Revoke"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Resend invitation confirmation */}
      <AlertDialog
        open={!!resendTarget}
        onOpenChange={(open) => { if (!open) setResendTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resend invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will resend the invitation email to {resendTarget?.email} and
              extend the expiry by 7 days.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResend}>
              {isPending ? "Resending..." : "Resend"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
