import { requireAdmin } from "@/lib/auth";
import { getTeamMembersForEmail, getEventsForReminder } from "./actions";
import { EmailClient } from "./email-client";

export default async function EmailPage() {
  await requireAdmin("admin");

  const [members, events] = await Promise.all([
    getTeamMembersForEmail(),
    getEventsForReminder(),
  ]);

  return (
    <EmailClient
      members={members}
      events={events}
    />
  );
}
