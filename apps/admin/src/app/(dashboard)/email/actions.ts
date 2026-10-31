"use server";

import { requireAdmin, requirePermission } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";
import {
  CustomEmail,
  AnnouncementEmail,
  EventReminderEmail,
} from "@/lib/email-templates";

interface SendCustomEmailInput {
  to: string[];
  subject: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export async function sendCustomEmail(input: SendCustomEmailInput) {
  const session = await requireAdmin("admin");

  if (!input.to.length) return { error: "No recipients selected." };
  if (!input.subject.trim()) return { error: "Subject is required." };
  if (!input.body.trim()) return { error: "Email body is required." };

  const supabase = await createServerSupabaseClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", input.to);

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const { data: users } = await supabase
    .from("admin_users")
    .select("user_id")
    .in("user_id", input.to)
    .eq("status", "active");

  const adminClient = (await import("@/lib/supabase/admin")).createServiceRoleClient();
  const { data: authUsers } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  const activeUserIds = (users ?? []).map((u) => u.user_id);
  const results: { email: string; success: boolean; error?: string }[] = [];

  for (const userId of activeUserIds) {
    const email = emailMap[userId];
    if (!email) {
      results.push({ email: userId, success: false, error: "No email found" });
      continue;
    }

    try {
      await sendEmail({
        to: email,
        subject: input.subject,
        react: CustomEmail({
          recipientName: nameMap[userId] ?? undefined,
          subject: input.subject,
          body: input.body,
          ctaLabel: input.ctaLabel || undefined,
          ctaUrl: input.ctaUrl || undefined,
        }),
      });
      results.push({ email, success: true });
    } catch (err) {
      results.push({
        email,
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  const sent = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  await writeAuditLog(session.userId, {
    action: "email.sent",
    targetType: "email",
    targetId: "broadcast",
    metadata: {
      subject: input.subject,
      recipient_count: activeUserIds.length,
      sent,
      failed,
    },
  });

  return { success: true, sent, failed, results };
}

export async function sendAnnouncementToAll(input: {
  subject: string;
  body: string;
}) {
  const session = await requireAdmin("admin");

  if (!input.subject.trim()) return { error: "Subject is required." };
  if (!input.body.trim()) return { error: "Body is required." };

  const supabase = await createServerSupabaseClient();

  const { data: activeMembers } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("status", "active");

  if (!activeMembers?.length) return { error: "No active team members found." };

  const userIds = activeMembers.map((m) => m.user_id);

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", userIds);

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const adminClient = (await import("@/lib/supabase/admin")).createServiceRoleClient();
  const { data: authUsers } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  let sent = 0;
  let failed = 0;

  for (const userId of userIds) {
    const email = emailMap[userId];
    if (!email) {
      failed++;
      continue;
    }

    try {
      await sendEmail({
        to: email,
        subject: input.subject,
        react: AnnouncementEmail({
          recipientName: nameMap[userId] ?? "Team Member",
          subject: input.subject,
          body: input.body,
        }),
      });
      sent++;
    } catch {
      failed++;
    }
  }

  await writeAuditLog(session.userId, {
    action: "email.announcement",
    targetType: "email",
    targetId: "all_members",
    metadata: {
      subject: input.subject,
      total: userIds.length,
      sent,
      failed,
    },
  });

  return { success: true, sent, failed, total: userIds.length };
}

export async function sendEventReminder(input: {
  eventId: string;
  recipientIds: string[];
}) {
  const session = await requireAdmin("operations");

  const supabase = await createServerSupabaseClient();

  const { data: event } = await supabase
    .from("events")
    .select("id, title, starts_at, location_name, slug")
    .eq("id", input.eventId)
    .single();

  if (!event) return { error: "Event not found." };

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", input.recipientIds);

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  const adminClient = (await import("@/lib/supabase/admin")).createServiceRoleClient();
  const { data: authUsers } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  const emailMap: Record<string, string> = {};
  for (const u of authUsers?.users ?? []) {
    if (u.email) emailMap[u.id] = u.email;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hustlerhive.vercel.app";
  const eventDate = new Date(event.starts_at).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  let sent = 0;
  let failed = 0;

  for (const userId of input.recipientIds) {
    const email = emailMap[userId];
    if (!email) {
      failed++;
      continue;
    }

    try {
      await sendEmail({
        to: email,
        subject: `Reminder: ${event.title}`,
        react: EventReminderEmail({
          recipientName: nameMap[userId] ?? "Team Member",
          eventTitle: event.title,
          eventDate,
          eventLocation: event.location_name ?? undefined,
          eventUrl: `${siteUrl}/events/${event.slug}`,
        }),
      });
      sent++;
    } catch {
      failed++;
    }
  }

  await writeAuditLog(session.userId, {
    action: "email.event_reminder",
    targetType: "event",
    targetId: event.id,
    metadata: {
      event_title: event.title,
      total: input.recipientIds.length,
      sent,
      failed,
    },
  });

  return { success: true, sent, failed, total: input.recipientIds.length };
}

export async function getTeamMembersForEmail() {
  const session = await requireAdmin("admin");
  const supabase = await createServerSupabaseClient();

  const { data: members } = await supabase
    .from("admin_users")
    .select("user_id, role, department, status")
    .eq("status", "active")
    .order("role");

  if (!members?.length) return [];

  const userIds = members.map((m) => m.user_id);

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", userIds);

  const nameMap: Record<string, string> = {};
  for (const p of profiles ?? []) {
    nameMap[p.user_id] = p.full_name;
  }

  return members.map((m) => ({
    userId: m.user_id,
    name: nameMap[m.user_id] ?? "Unknown",
    role: m.role,
    department: m.department,
  }));
}

export async function getEventsForReminder() {
  await requireAdmin("operations");
  const supabase = await createServerSupabaseClient();

  const { data: events } = await supabase
    .from("events")
    .select("id, title, starts_at, location_name")
    .in("status", ["published", "completed"])
    .order("starts_at", { ascending: false })
    .limit(20);

  return events ?? [];
}
