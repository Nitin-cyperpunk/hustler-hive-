"use server";

import { requireAdmin } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { AdminSession } from "@/lib/auth";
import {
  CustomEmail,
  AnnouncementEmail,
  EventReminderEmail,
} from "@/lib/email-templates";

interface SendCustomEmailInput {
  to: string[];
  manualRecipients?: string[];
  subject: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

const MAX_CUSTOM_RECIPIENTS = 100;
const MAX_EMAILS_PER_HOUR = 100;

async function checkEmailRateLimit(session: AdminSession, requested: number) {
  const adminClient = createServiceRoleClient();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await adminClient.from("audit_logs")
    .select("id", { count: "exact", head: true })
    .eq("actor_id", session.userId)
    .in("action", ["email.sent", "email.failed"])
    .gte("created_at", since);
  if (error) return `Could not check email sending limits: ${error.message}`;
  if ((count ?? 0) + requested > MAX_EMAILS_PER_HOUR) {
    return `Sending is limited to ${MAX_EMAILS_PER_HOUR} email attempts per hour per admin account. Try again later or send a smaller batch.`;
  }
  return null;
}

async function sendTrackedEmail({
  session,
  to,
  subject,
  recipientName,
  category,
  react,
}: {
  session: AdminSession;
  to: string;
  subject: string;
  recipientName?: string;
  category: string;
  react: React.ReactElement;
}) {
  try {
    const response = await sendEmail({ to, subject, react });
    await writeAuditLog(session.userId, {
      action: "email.sent",
      targetType: "email",
      targetId: response?.id ?? null,
      metadata: {
        category,
        subject,
        recipient: to,
        recipient_name: recipientName ?? null,
        provider_status: "accepted",
        resend_message_id: response?.id ?? null,
      },
    });
    return { email: to, success: true as const, messageId: response?.id ?? null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email provider error";
    await writeAuditLog(session.userId, {
      action: "email.failed",
      targetType: "email",
      metadata: { category, subject, recipient: to, recipient_name: recipientName ?? null, failure_reason: message },
    });
    return { email: to, success: false as const, error: message };
  }
}

export async function sendCustomEmail(input: SendCustomEmailInput) {
  const session = await requireAdmin("admin");

  if (!input || !Array.isArray(input.to)) return { error: "Select at least one recipient." };
  const recipientIds = [...new Set(input.to.filter((id): id is string => typeof id === "string"))];
  const manualRecipients = [...new Set((Array.isArray(input.manualRecipients) ? input.manualRecipients : []).filter((value): value is string => typeof value === "string").map((value) => value.trim().toLowerCase()).filter(Boolean))];
  if (manualRecipients.length > 0 && session.role !== "super_admin") return { error: "Only a Super Admin can send to manually entered email addresses." };
  const invalidAddress = manualRecipients.find((address) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address));
  if (invalidAddress) return { error: `Invalid recipient email: ${invalidAddress}` };
  if (!recipientIds.length && manualRecipients.length === 0) return { error: "Select at least one team member or enter a recipient email." };
  if (recipientIds.length + manualRecipients.length > MAX_CUSTOM_RECIPIENTS) return { error: `Choose no more than ${MAX_CUSTOM_RECIPIENTS} recipients per email.` };
  if (typeof input.subject !== "string" || !input.subject.trim()) return { error: "Subject is required." };
  if (input.subject.trim().length > 200) return { error: "Subject must be 200 characters or fewer." };
  if (typeof input.body !== "string" || !input.body.trim()) return { error: "Email body is required." };
  if (input.body.length > 12000) return { error: "Email body must be 12,000 characters or fewer." };
  if (input.ctaUrl && !/^https:\/\//i.test(input.ctaUrl)) return { error: "The email button URL must use HTTPS." };

  const supabase = await createServerSupabaseClient();

  const { data: profiles, error: profilesError } = recipientIds.length > 0
    ? await supabase.from("profiles").select("user_id, full_name").in("user_id", recipientIds)
    : { data: [], error: null };
  if (profilesError) return { error: `Could not load recipient profiles: ${profilesError.message}` };

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const { data: users, error: usersError } = recipientIds.length > 0
    ? await supabase.from("admin_users").select("user_id").in("user_id", recipientIds).eq("status", "active")
    : { data: [], error: null };
  if (usersError) return { error: `Could not verify active recipients: ${usersError.message}` };

  const adminClient = recipientIds.length > 0 ? createServiceRoleClient() : null;
  const { data: authUsers, error: authUsersError } = adminClient
    ? await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })
    : { data: { users: [] }, error: null };
  if (authUsersError) return { error: `Could not load recipient email addresses: ${authUsersError.message}` };

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  const activeUserIds = (users ?? []).map((u) => u.user_id);
  if (activeUserIds.length === 0 && manualRecipients.length === 0) return { error: "None of the selected recipients are active team members." };
  const rateLimitError = await checkEmailRateLimit(session, activeUserIds.length + manualRecipients.length);
  if (rateLimitError) return { error: rateLimitError };
  const results: { email: string; success: boolean; error?: string; messageId?: string | null }[] = [];

  for (const userId of activeUserIds) {
    const email = emailMap[userId];
    if (!email) {
      const message = "No email address found for this active member.";
      await writeAuditLog(session.userId, {
        action: "email.failed",
        targetType: "email",
        metadata: { category: "custom", subject: input.subject, recipient_user_id: userId, failure_reason: message },
      });
      results.push({ email: userId, success: false, error: message });
      continue;
    }

    try {
      const result = await sendTrackedEmail({
        session,
        to: email,
        subject: input.subject,
        recipientName: nameMap[userId],
        category: "custom",
        react: CustomEmail({
          recipientName: nameMap[userId] ?? undefined,
          subject: input.subject,
          body: input.body,
          ctaLabel: input.ctaLabel || undefined,
          ctaUrl: input.ctaUrl || undefined,
        }),
      });
      results.push(result);
    } catch (err) {
      results.push({ email, success: false, error: err instanceof Error ? err.message : "Unknown error" });
    }
  }

  const selectedEmails = new Set(activeUserIds.map((userId) => emailMap[userId]?.toLowerCase()).filter((email): email is string => !!email));
  for (const email of manualRecipients) {
    if (selectedEmails.has(email)) continue;
    results.push(await sendTrackedEmail({
      session,
      to: email,
      subject: input.subject,
      category: "custom_manual",
      react: CustomEmail({ subject: input.subject, body: input.body, ctaLabel: input.ctaLabel || undefined, ctaUrl: input.ctaUrl || undefined }),
    }));
  }

  const sent = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  return { success: true, sent, failed, results };
}

export async function sendAnnouncementToAll(input: {
  subject: string;
  body: string;
}) {
  const session = await requireAdmin("admin");

  if (!input || typeof input.subject !== "string" || !input.subject.trim()) return { error: "Subject is required." };
  if (input.subject.trim().length > 200) return { error: "Subject must be 200 characters or fewer." };
  if (typeof input.body !== "string" || !input.body.trim()) return { error: "Body is required." };
  if (input.body.length > 12000) return { error: "Email body must be 12,000 characters or fewer." };

  const supabase = await createServerSupabaseClient();

  const { data: activeMembers, error: membersError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("status", "active");

  if (membersError) return { error: `Could not load active team members: ${membersError.message}` };
  if (!activeMembers?.length) return { error: "No active team members found." };
  if (activeMembers.length > MAX_CUSTOM_RECIPIENTS) return { error: `This announcement has ${activeMembers.length} recipients. The current safe batch limit is ${MAX_CUSTOM_RECIPIENTS}.` };
  const rateLimitError = await checkEmailRateLimit(session, activeMembers.length);
  if (rateLimitError) return { error: rateLimitError };

  const userIds = activeMembers.map((m) => m.user_id);

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", userIds);
  if (profilesError) return { error: `Could not load recipient profiles: ${profilesError.message}` };

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const adminClient = createServiceRoleClient();
  const { data: authUsers, error: authUsersError } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (authUsersError) return { error: `Could not load recipient email addresses: ${authUsersError.message}` };

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  const results: { email: string; success: boolean; error?: string; messageId?: string | null }[] = [];

  for (const userId of userIds) {
    const email = emailMap[userId];
    if (!email) {
      const message = "No email address found for this active member.";
      await writeAuditLog(session.userId, {
        action: "email.failed",
        targetType: "email",
        metadata: { category: "announcement", subject: input.subject, recipient_user_id: userId, failure_reason: message },
      });
      results.push({ email: userId, success: false, error: message });
      continue;
    }

    results.push(await sendTrackedEmail({
        session,
        to: email,
        subject: input.subject,
        recipientName: nameMap[userId] ?? "Team Member",
        category: "announcement",
        react: AnnouncementEmail({
          recipientName: nameMap[userId] ?? "Team Member",
          subject: input.subject,
          body: input.body,
        }),
      }));
  }
  const sent = results.filter((result) => result.success).length;
  const failed = results.length - sent;
  return { success: true, sent, failed, total: userIds.length };
}

export async function sendEventReminder(input: {
  eventId: string;
  recipientIds: string[];
}) {
  const session = await requireAdmin("operations");
  if (!input || !Array.isArray(input.recipientIds) || input.recipientIds.length === 0) return { error: "Select at least one active recipient." };
  if (typeof input.eventId !== "string" || !input.eventId) return { error: "Choose an event." };
  if (input.recipientIds.length > MAX_CUSTOM_RECIPIENTS) return { error: `Choose no more than ${MAX_CUSTOM_RECIPIENTS} recipients per reminder.` };

  const supabase = await createServerSupabaseClient();

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, title, starts_at, location_name, slug")
    .eq("id", input.eventId)
    .eq("status", "published")
    .single();

  if (eventError) return { error: `Could not load the event: ${eventError.message}` };
  if (!event) return { error: "Event not found." };
  if (new Date(event.starts_at).getTime() <= Date.now()) return { error: "Reminders can only be sent for upcoming events." };

  const requestedIds = [...new Set(input.recipientIds.filter((id) => typeof id === "string"))];
  const { data: activeMembers, error: memberError } = await supabase.from("admin_users")
    .select("user_id").in("user_id", requestedIds).eq("status", "active");
  if (memberError) return { error: `Could not verify active recipients: ${memberError.message}` };
  const activeIds = new Set((activeMembers ?? []).map((member) => member.user_id));
  const recipientIds = requestedIds.filter((id) => activeIds.has(id));
  if (!recipientIds.length) return { error: "No selected recipients are active team members." };
  const rateLimitError = await checkEmailRateLimit(session, recipientIds.length);
  if (rateLimitError) return { error: rateLimitError };

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", recipientIds);
  if (profilesError) return { error: `Could not load recipient profiles: ${profilesError.message}` };

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const adminClient = createServiceRoleClient();
  const { data: authUsers, error: authUsersError } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (authUsersError) return { error: `Could not load recipient email addresses: ${authUsersError.message}` };

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hustlerhive.tech";
  const eventDate = new Date(event.starts_at).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const results: { email: string; success: boolean; error?: string; messageId?: string | null }[] = [];

  for (const userId of recipientIds) {
    const email = emailMap[userId];
    if (!email) {
      const message = "No email address found for this member.";
      await writeAuditLog(session.userId, {
        action: "email.failed",
        targetType: "email",
        targetId: event.id,
        metadata: { category: "event_reminder", subject: `Reminder: ${event.title}`, recipient_user_id: userId, failure_reason: message },
      });
      results.push({ email: userId, success: false, error: message });
      continue;
    }

    results.push(await sendTrackedEmail({
        session,
        to: email,
        subject: `Reminder: ${event.title}`,
        recipientName: nameMap[userId] ?? "Team Member",
        category: "event_reminder",
        react: EventReminderEmail({
          recipientName: nameMap[userId] ?? "Team Member",
          eventTitle: event.title,
          eventDate,
          eventLocation: event.location_name ?? undefined,
          eventUrl: `${siteUrl}/events/${event.slug}`,
        }),
      }));
  }
  const sent = results.filter((result) => result.success).length;
  const failed = results.length - sent;
  return { success: true, sent, failed, total: recipientIds.length, results };
}

export async function getTeamMembersForEmail() {
  await requireAdmin("admin");
  const supabase = await createServerSupabaseClient();

  const { data: members, error: membersError } = await supabase
    .from("admin_users")
    .select("user_id, role, department, status")
    .eq("status", "active")
    .order("role");
  if (membersError) throw new Error(`Could not load team email recipients: ${membersError.message}`);

  if (!members?.length) return [];

  const userIds = members.map((m) => m.user_id);

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", userIds);
  if (profilesError) throw new Error(`Could not load recipient names: ${profilesError.message}`);

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  // Resolve only active member IDs through the server-only Auth Admin API.
  // The service-role client and email addresses never reach the browser except
  // for members already authorized to use the email composer.
  const adminClient = createServiceRoleClient();
  const emailMap = new Map<string, string>();
  for (let index = 0; index < members.length; index += 10) {
    const batch = await Promise.all(members.slice(index, index + 10).map(async (member) => {
      const { data, error } = await adminClient.auth.admin.getUserById(member.user_id);
      if (error) throw new Error(`Could not load an active member email address: ${error.message}`);
      return { userId: member.user_id, email: data.user.email };
    }));
    for (const user of batch) if (user.email) emailMap.set(user.userId, user.email);
  }

  return members.flatMap((m) => {
    const email = emailMap.get(m.user_id);
    return email ? [{
      userId: m.user_id,
      name: nameMap[m.user_id] ?? "Unknown",
      email,
      role: m.role,
      department: m.department,
    }] : [];
  });
}

export async function getEventsForReminder() {
  await requireAdmin("operations");
  const supabase = await createServerSupabaseClient();

  const { data: events, error } = await supabase
    .from("events")
    .select("id, title, starts_at, location_name")
    .eq("status", "published")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(20);
  if (error) throw new Error(`Could not load upcoming events: ${error.message}`);

  return events ?? [];
}

export async function sendTestEmail(input: { subject: string; body: string }) {
  const session = await requireAdmin("admin");
  if (!input || typeof input.subject !== "string" || !input.subject.trim()) return { error: "Subject is required." };
  if (input.subject.trim().length > 200) return { error: "Subject must be 200 characters or fewer." };
  if (typeof input.body !== "string" || !input.body.trim()) return { error: "Email body is required." };
  if (input.body.length > 12000) return { error: "Email body must be 12,000 characters or fewer." };
  const rateLimitError = await checkEmailRateLimit(session, 1);
  if (rateLimitError) return { error: rateLimitError };

  const result = await sendTrackedEmail({
    session,
    to: session.email,
    subject: `[Test] ${input.subject}`,
    recipientName: session.email,
    category: "test",
    react: CustomEmail({ recipientName: session.email, subject: `[Test] ${input.subject}`, body: input.body }),
  });
  if (!result.success) return { error: result.error };
  return { success: true, messageId: result.messageId };
}

export async function getEmailHistory(page = 1, pageSize = 25) {
  await requireAdmin("admin");
  const safePageSize = [10, 25, 50, 100].includes(pageSize) ? pageSize : 25;
  const safeRequestedPage = Math.max(1, Math.floor(page) || 1);
  const supabase = await createServerSupabaseClient();
  const { data, error, count } = await supabase.from("audit_logs")
    .select("id, action, target_id, metadata, created_at")
    .in("action", ["email.sent", "email.failed"])
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((safeRequestedPage - 1) * safePageSize, safeRequestedPage * safePageSize - 1);
  if (error) return { error: `Could not load email history: ${error.message}`, entries: [], total: 0, page: 1, pageSize: safePageSize };
  const total = count ?? 0;
  const safePage = Math.min(safeRequestedPage, Math.max(1, Math.ceil(total / safePageSize)));
  const currentData = safePage === safeRequestedPage ? data : (await supabase.from("audit_logs")
    .select("id, action, target_id, metadata, created_at")
    .in("action", ["email.sent", "email.failed"])
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((safePage - 1) * safePageSize, safePage * safePageSize - 1)).data;

  const entries = (currentData ?? []).filter((row) => {
    const metadata = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata) ? row.metadata as Record<string, unknown> : {};
    return typeof metadata.recipient === "string";
  }).map((row) => {
    const metadata = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata) ? row.metadata as Record<string, unknown> : {};
    return {
      id: row.id,
      createdAt: row.created_at,
      subject: typeof metadata.subject === "string" ? metadata.subject : "(no subject)",
      recipient: typeof metadata.recipient === "string" ? metadata.recipient : "",
      category: typeof metadata.category === "string" ? metadata.category : "custom",
      status: row.action === "email.sent" ? "accepted" as const : "failed" as const,
      messageId: typeof metadata.resend_message_id === "string" ? metadata.resend_message_id : null,
      failureReason: typeof metadata.failure_reason === "string" ? metadata.failure_reason : null,
    };
  });
  return { entries, total, page: safePage, pageSize: safePageSize };
}
