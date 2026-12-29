"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, roleLevel } from "@/lib/auth";
import type { AdminRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";
import { getAdminUrl } from "@/lib/urls";

const VALID_ROLES = [
  "admin",
  "operations",
  "social_media",
  "creative",
  "logistics",
  "volunteer",
  "member",
] as const;

const VALID_DEPARTMENTS = [
  "operations",
  "social_media",
  "creative",
  "logistics",
  "general",
] as const;

type InvitableRole = (typeof VALID_ROLES)[number];
type Department = (typeof VALID_DEPARTMENTS)[number];

function isValidRole(role: string): role is InvitableRole {
  return (VALID_ROLES as readonly string[]).includes(role);
}

function isValidDepartment(dept: string): dept is Department {
  return (VALID_DEPARTMENTS as readonly string[]).includes(dept);
}

function canAssignRole(actorRole: AdminRole, targetRole: string): boolean {
  if (targetRole === "super_admin") return false;
  if (targetRole === "admin" && actorRole !== "super_admin") return false;
  return roleLevel(actorRole) > roleLevel(targetRole as AdminRole);
}

export async function inviteTeamMember(formData: FormData) {
  const session = await requirePermission("users.invite");

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const fullName = (formData.get("full_name") as string)?.trim();
  const role = formData.get("role") as string;
  const department = (formData.get("department") as string) || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!email || !fullName || !role) {
    return { error: "Email, name, and role are required." };
  }

  if (!isValidRole(role)) {
    return { error: "Invalid role." };
  }

  if (department && !isValidDepartment(department)) {
    return { error: "Invalid department." };
  }

  if (!canAssignRole(session.role, role)) {
    return { error: "You cannot assign a role equal to or above your own." };
  }

  const adminClient = createServiceRoleClient();

  const { data: existingInv } = await adminClient
    .from("invitations")
    .select("id")
    .eq("email", email)
    .eq("status", "pending")
    .single();

  if (existingInv) {
    return { error: "A pending invitation already exists for this email." };
  }

  const { data: existingUsers } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  const existingUser = existingUsers?.users.find(
    (u: { email?: string }) => u.email?.toLowerCase() === email,
  );
  if (existingUser) {
    const { data: adminRow } = await adminClient
      .from("admin_users")
      .select("role, status")
      .eq("user_id", existingUser.id)
      .single();

    if (adminRow) {
      return {
        error: `This email already belongs to a team member (role: ${adminRow.role}, status: ${adminRow.status}).`,
      };
    }
  }

  const { data: invitation, error: invError } = await adminClient
    .from("invitations")
    .insert({
      email,
      full_name: fullName,
      role,
      department: department as "operations" | "social_media" | "creative" | "logistics" | "general" | null,
      notes,
      invited_by: session.userId,
    })
    .select("id")
    .single();

  if (invError) {
    if (invError.code === "23505") {
      return { error: "A pending invitation already exists for this email." };
    }
    return { error: invError.message };
  }

  const { data: invitedUser, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(email, {
      data: {
        full_name: fullName,
        invited_role: role,
        invited_department: department,
      },
      redirectTo: `${getAdminUrl()}/auth/callback?next=/onboarding`,
    });

  if (inviteError) {
    await adminClient
      .from("invitations")
      .update({ status: "revoked" })
      .eq("id", invitation.id);
    return {
      error: `Failed to send invitation email: ${inviteError.message}`,
    };
  }

  if (invitedUser?.user) {
    const { error: profileError } = await adminClient.from("profiles").upsert({
      user_id: invitedUser.user.id,
      full_name: fullName,
    });
    if (profileError) {
      return { error: `Invitation email sent, but profile creation failed: ${profileError.message}` };
    }

    const { error: adminUserError } = await adminClient.from("admin_users").upsert({
      user_id: invitedUser.user.id,
      role,
      status: "invited",
      department: department as "operations" | "social_media" | "creative" | "logistics" | "general" | null,
    });
    if (adminUserError) {
      return { error: `Invitation email sent, but team access setup failed: ${adminUserError.message}` };
    }

    await adminClient
      .from("invitations")
      .update({ accepted_by: invitedUser.user.id })
      .eq("id", invitation.id);
  }

  await writeAuditLog(session.userId, {
    action: "invitation.created",
    targetType: "invitation",
    targetId: invitation.id,
    metadata: { email, role, department, full_name: fullName },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function resendInvitation(invitationId: string) {
  const session = await requirePermission("users.invite");
  const adminClient = createServiceRoleClient();

  const { data: inv } = await adminClient
    .from("invitations")
    .select("id, email, full_name, role, department, status")
    .eq("id", invitationId)
    .single();

  if (!inv || inv.status !== "pending") {
    return { error: "Invitation not found or already processed." };
  }

  const { error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(inv.email, {
      data: {
        full_name: inv.full_name,
        invited_role: inv.role,
        invited_department: inv.department,
      },
      redirectTo: `${getAdminUrl()}/auth/callback?next=/onboarding`,
    });

  if (inviteError) {
    return { error: `Failed to resend: ${inviteError.message}` };
  }

  await adminClient
    .from("invitations")
    .update({
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .eq("id", invitationId);

  await writeAuditLog(session.userId, {
    action: "invitation.resent",
    targetType: "invitation",
    targetId: invitationId,
    metadata: { email: inv.email },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function revokeInvitation(invitationId: string) {
  const session = await requirePermission("users.invite");
  const adminClient = createServiceRoleClient();

  const { data: inv } = await adminClient
    .from("invitations")
    .select("id, email, status, accepted_by")
    .eq("id", invitationId)
    .single();

  if (!inv || inv.status !== "pending") {
    return { error: "Invitation not found or already processed." };
  }

  const { error } = await adminClient
    .from("invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId);

  if (error) return { error: error.message };

  if (inv.accepted_by) {
    await adminClient
      .from("admin_users")
      .update({ status: "deactivated" })
      .eq("user_id", inv.accepted_by)
      .eq("status", "invited");
  }

  await writeAuditLog(session.userId, {
    action: "invitation.revoked",
    targetType: "invitation",
    targetId: invitationId,
    metadata: { email: inv.email },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function removeUnfinishedInvite(invitationId: string) {
  const session = await requirePermission("users.invite");
  const adminClient = createServiceRoleClient();
  const { data: invitation, error: lookupError } = await adminClient
    .from("invitations")
    .select("id, email, status, accepted_by")
    .eq("id", invitationId)
    .single();
  if (lookupError || !invitation) return { error: "Invitation not found." };
  if (invitation.status !== "pending") return { error: "Only pending invitations can be reset." };

  let invitedUserId = invitation.accepted_by;
  if (!invitedUserId) {
    const { data: users } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    invitedUserId = users?.users.find((user) => user.email?.toLowerCase() === invitation.email.toLowerCase())?.id ?? null;
  }

  if (invitedUserId) {
    const { data: member } = await adminClient.from("admin_users")
      .select("status").eq("user_id", invitedUserId).maybeSingle();
    if (!member || member.status !== "invited") {
      return { error: "This account is already active. Deactivate it through Team Management instead." };
    }
    const { error: unlinkError } = await adminClient.from("invitations")
      .update({ accepted_by: null }).eq("id", invitation.id).eq("status", "pending");
    if (unlinkError) return { error: unlinkError.message };

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(invitedUserId);
    if (deleteError) {
      await adminClient.from("invitations").update({ accepted_by: invitedUserId }).eq("id", invitation.id);
      return { error: `Could not remove the unfinished Auth account: ${deleteError.message}` };
    }
  }

  const { error } = await adminClient.from("invitations")
    .update({ status: "revoked", activation_started_at: null })
    .eq("id", invitation.id).eq("status", "pending");
  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "invitation.reset",
    targetType: "invitation",
    targetId: invitation.id,
    metadata: { email: invitation.email },
  });
  revalidatePath("/team");
  return { success: true };
}

export async function resetAndResendInvitation(invitationId: string) {
  const session = await requirePermission("users.invite");
  const adminClient = createServiceRoleClient();
  const { data: oldInvite } = await adminClient.from("invitations")
    .select("id, email, full_name, role, department, status")
    .eq("id", invitationId).single();
  if (!oldInvite || oldInvite.status !== "pending") return { error: "Invitation is no longer pending." };

  const cleanup = await removeUnfinishedInvite(invitationId);
  if ("error" in cleanup) return cleanup;

  const { data: invite, error: insertError } = await adminClient.from("invitations").insert({
    email: oldInvite.email,
    full_name: oldInvite.full_name,
    role: oldInvite.role,
    department: oldInvite.department,
    invited_by: session.userId,
  }).select("id").single();
  if (insertError || !invite) return { error: insertError?.message ?? "Could not create a fresh invitation." };

  const { data: authInvite, error: sendError } = await adminClient.auth.admin.inviteUserByEmail(oldInvite.email, {
    data: { full_name: oldInvite.full_name, invited_role: oldInvite.role, invited_department: oldInvite.department },
    redirectTo: `${getAdminUrl()}/auth/callback?next=/onboarding`,
  });
  if (sendError || !authInvite?.user) {
    await adminClient.from("invitations").update({ status: "revoked" }).eq("id", invite.id);
    return { error: `Could not send a fresh invitation: ${sendError?.message ?? "Supabase returned no user."}` };
  }

  const { error: profileError } = await adminClient.from("profiles").upsert({ user_id: authInvite.user.id, full_name: oldInvite.full_name });
  const { error: memberError } = await adminClient.from("admin_users").upsert({
    user_id: authInvite.user.id,
    role: oldInvite.role,
    department: oldInvite.department,
    status: "invited",
  });
  if (profileError || memberError) return { error: `Fresh email sent, but account setup needs attention: ${(profileError ?? memberError)?.message}` };
  await adminClient.from("invitations").update({ accepted_by: authInvite.user.id }).eq("id", invite.id);
  await writeAuditLog(session.userId, { action: "invitation.resent", targetType: "invitation", targetId: invite.id, metadata: { email: oldInvite.email, reset_previous_account: true } });
  revalidatePath("/team");
  return { success: true };
}

export async function changeTeamMemberRole(
  targetUserId: string,
  newRole: string,
) {
  const session = await requirePermission("users.update_role");
  const supabase = await createServerSupabaseClient();

  if (!isValidRole(newRole)) {
    return { error: "Invalid role." };
  }

  if (targetUserId === session.userId) {
    return { error: "You cannot change your own role." };
  }

  if (!canAssignRole(session.role, newRole)) {
    return { error: "You cannot assign a role equal to or above your own." };
  }

  const { data: target } = await supabase
    .from("admin_users")
    .select("role, status")
    .eq("user_id", targetUserId)
    .single();

  if (!target) {
    return { error: "Team member not found." };
  }

  if (target.role === "super_admin") {
    return { error: "Cannot change the role of a Super Admin." };
  }

  if (roleLevel(target.role as AdminRole) >= roleLevel(session.role)) {
    return { error: "Cannot modify a user with a role equal to or above yours." };
  }

  if (target.role === newRole) {
    return { error: "Role is already set to this value." };
  }

  const adminClient = createServiceRoleClient();
  const { error } = await adminClient
    .from("admin_users")
    .update({ role: newRole })
    .eq("user_id", targetUserId);

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "role.changed",
    targetType: "user",
    targetId: targetUserId,
    metadata: { old_role: target.role, new_role: newRole },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function deactivateTeamMember(targetUserId: string) {
  const session = await requirePermission("users.deactivate");
  const supabase = await createServerSupabaseClient();

  if (targetUserId === session.userId) {
    return { error: "You cannot deactivate yourself." };
  }

  const { data: target } = await supabase
    .from("admin_users")
    .select("role, status")
    .eq("user_id", targetUserId)
    .single();

  if (!target) {
    return { error: "Team member not found." };
  }

  if (target.role === "super_admin") {
    const adminClient = createServiceRoleClient();
    const { count } = await adminClient
      .from("admin_users")
      .select("*", { count: "exact", head: true })
      .eq("role", "super_admin")
      .eq("status", "active");

    if ((count ?? 0) <= 1) {
      return {
        error: "Cannot deactivate the last active Super Admin.",
      };
    }
  }

  if (target.status === "deactivated") {
    return { error: "This member is already deactivated." };
  }

  const adminClient = createServiceRoleClient();
  const { error } = await adminClient
    .from("admin_users")
    .update({ status: "deactivated" })
    .eq("user_id", targetUserId);

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "user.deactivated",
    targetType: "user",
    targetId: targetUserId,
    metadata: { role: target.role },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function reactivateTeamMember(targetUserId: string) {
  const session = await requirePermission("users.deactivate");
  const supabase = await createServerSupabaseClient();

  const { data: target } = await supabase
    .from("admin_users")
    .select("role, status")
    .eq("user_id", targetUserId)
    .single();

  if (!target) {
    return { error: "Team member not found." };
  }

  if (target.status !== "deactivated") {
    return { error: "This member is not deactivated." };
  }

  const adminClient = createServiceRoleClient();
  const { error } = await adminClient
    .from("admin_users")
    .update({ status: "active" })
    .eq("user_id", targetUserId);

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "user.reactivated",
    targetType: "user",
    targetId: targetUserId,
    metadata: { role: target.role },
  });

  revalidatePath("/team");
  return { success: true };
}

export async function permanentlyDeleteTeamMember(targetUserId: string) {
  const session = await requirePermission("users.manage_access");
  if (session.role !== "super_admin") return { error: "Only a Super Admin can permanently delete accounts." };
  if (targetUserId === session.userId) return { error: "You cannot delete your own Super Admin account." };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
    return { error: "The selected user ID is invalid." };
  }

  const adminClient = createServiceRoleClient();
  const { data: target, error: lookupError } = await adminClient.from("admin_users")
    .select("role, status").eq("user_id", targetUserId).maybeSingle();
  if (lookupError) return { error: lookupError.message };
  if (!target) {
    const { data: priorDeletion, error: auditLookupError } = await adminClient.from("audit_logs")
      .select("id").eq("action", "user.deleted").eq("target_type", "user").eq("target_id", targetUserId).limit(1).maybeSingle();
    if (auditLookupError) return { error: `Could not verify the previous deletion: ${auditLookupError.message}` };
    if (!priorDeletion) return { error: "This account is not an active team member." };

    const { data: retryFiles, error: retryListError } = await adminClient.storage
      .from("community-media")
      .list("avatars", { limit: 1000, search: targetUserId });
    if (retryListError) return { error: `The user is already deleted, but avatar cleanup retry failed: ${retryListError.message}` };
    const retryPaths = (retryFiles ?? [])
      .filter((file) => file.name.startsWith(`${targetUserId}.`))
      .map((file) => `avatars/${file.name}`);
    if (retryPaths.length > 0) {
      const { error: retryRemoveError } = await adminClient.storage.from("community-media").remove(retryPaths);
      if (retryRemoveError) return { error: `The user is already deleted, but avatar cleanup retry failed: ${retryRemoveError.message}` };
    }
    await writeAuditLog(session.userId, {
      action: "user.avatar_cleanup_retried",
      targetType: "user",
      targetId: targetUserId,
      metadata: { outcome: "complete" },
    });
    revalidatePath("/team");
    return { success: true };
  }

  const [{ data: authResult }, { data: profile }] = await Promise.all([
    adminClient.auth.admin.getUserById(targetUserId),
    adminClient.from("profiles").select("full_name").eq("user_id", targetUserId).maybeSingle(),
  ]);
  const deletedEmail = authResult.user?.email ?? null;
  const deletedName = profile?.full_name ?? null;

  if (target.role === "super_admin" && target.status === "active") {
    const { count, error: countError } = await adminClient.from("admin_users")
      .select("user_id", { count: "exact", head: true }).eq("role", "super_admin").eq("status", "active");
    if (countError) return { error: countError.message };
    if ((count ?? 0) <= 1) return { error: "Cannot delete the last active Super Admin." };
  }

  let pendingInvites: Array<{ id: string; activation_started_at: string | null }> = [];
  if (deletedEmail) {
    const { data: relatedInvites, error: inviteLookupError } = await adminClient.from("invitations")
      .select("id, activation_started_at").eq("email", deletedEmail).eq("status", "pending");
    if (inviteLookupError) return { error: `Could not inspect pending invitations: ${inviteLookupError.message}` };
    pendingInvites = relatedInvites ?? [];
    if (pendingInvites.length > 0) {
      const { error: revokePendingError } = await adminClient.from("invitations")
        .update({ status: "revoked", activation_started_at: null })
        .in("id", pendingInvites.map((invite) => invite.id));
      if (revokePendingError) return { error: `Could not close pending invitations: ${revokePendingError.message}` };
    }
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(targetUserId);
  if (deleteError) {
    for (const invite of pendingInvites) {
      await adminClient.from("invitations").update({
        status: "pending",
        activation_started_at: invite.activation_started_at,
      }).eq("id", invite.id);
    }
    return { error: `Failed to delete user: ${deleteError.message}` };
  }

  // Profile avatars are the only user-specific files in the shared media bucket.
  // Gallery/event media are shared historical content and must remain in place.
  const { data: avatarFiles, error: avatarListError } = await adminClient.storage
    .from("community-media")
    .list("avatars", { limit: 1000, search: targetUserId });
  let avatarCleanupWarning: string | undefined;
  if (avatarListError) {
    avatarCleanupWarning = `The account was deleted, but its avatar could not be checked for cleanup: ${avatarListError.message}`;
  } else {
    const ownedAvatarPaths = (avatarFiles ?? [])
      .filter((file) => file.name.startsWith(`${targetUserId}.`))
      .map((file) => `avatars/${file.name}`);
    if (ownedAvatarPaths.length > 0) {
      const { error: avatarRemoveError } = await adminClient.storage
        .from("community-media")
        .remove(ownedAvatarPaths);
      if (avatarRemoveError) {
        avatarCleanupWarning = `The account was deleted, but avatar cleanup failed: ${avatarRemoveError.message}`;
      }
    }
  }

  await writeAuditLog(session.userId, {
    action: "user.deleted",
    targetType: "user",
    targetId: targetUserId,
    metadata: {
      deleted_role: target.role,
      previous_status: target.status,
      deleted_email: deletedEmail,
      deleted_name: deletedName,
      revoked_pending_invitation_count: pendingInvites.length,
      outcome: avatarCleanupWarning ? "deleted_with_avatar_cleanup_warning" : "deleted",
    },
  });
  revalidatePath("/team");
  return { success: true, warning: avatarCleanupWarning };
}
