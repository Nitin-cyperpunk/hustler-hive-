import { requireAdmin } from "@/lib/auth";
import { getTeamMembersForEmail, getEventsForReminder, getEmailHistory } from "./actions";
import { EmailClient } from "./email-client";

export default async function EmailPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireAdmin("admin");
  const params = await searchParams;
  const requestedPage = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;
  const requestedSize = Number(Array.isArray(params.pageSize) ? params.pageSize[0] : params.pageSize) || 25;

  const [members, events, history] = await Promise.all([
    getTeamMembersForEmail(),
    getEventsForReminder(),
    getEmailHistory(requestedPage, requestedSize),
  ]);
  if (history.error) throw new Error(history.error);

  return (
    <EmailClient
      members={members}
      events={events}
      history={history.entries}
      historyPagination={{ page: history.page, pageSize: history.pageSize, total: history.total }}
      canSendManual={session.role === "super_admin"}
    />
  );
}
