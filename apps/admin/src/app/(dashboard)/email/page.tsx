import { requireAdmin } from "@/lib/auth";
import { getTeamMembersForEmail, getEventsForReminder, getEmailHistory } from "./actions";
import { EmailClient } from "./email-client";

export default async function EmailPage() {
  const session = await requireAdmin("admin");

  const [members, events, history] = await Promise.all([
    getTeamMembersForEmail(),
    getEventsForReminder(),
    getEmailHistory(),
  ]);
  if (history.error) throw new Error(history.error);

  return (
    <EmailClient
      members={members}
      events={events}
      history={history.entries}
      canSendManual={session.role === "super_admin"}
    />
  );
}
