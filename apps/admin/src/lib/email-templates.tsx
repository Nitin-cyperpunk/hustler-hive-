import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Hr,
  Link,
  Preview,
  Img,
} from "@react-email/components";
import * as React from "react";

const BRAND = {
  bg: "#080B12",
  surface: "#121C2C",
  cyan: "#22D3EE",
  yellow: "#FACC15",
  text: "#F8FAFC",
  muted: "#94A3B8",
  border: "#1E293B",
} as const;

const baseStyles = {
  body: {
    backgroundColor: BRAND.bg,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    margin: "0",
    padding: "0",
  },
  container: {
    backgroundColor: BRAND.surface,
    borderRadius: "12px",
    border: `1px solid ${BRAND.border}`,
    margin: "40px auto",
    maxWidth: "560px",
    padding: "0",
  },
  header: {
    backgroundColor: BRAND.bg,
    borderRadius: "12px 12px 0 0",
    padding: "32px 40px 24px",
    textAlign: "center" as const,
  },
  content: {
    padding: "32px 40px",
  },
  footer: {
    borderTop: `1px solid ${BRAND.border}`,
    padding: "24px 40px",
    textAlign: "center" as const,
  },
  heading: {
    color: BRAND.text,
    fontSize: "22px",
    fontWeight: "700" as const,
    lineHeight: "1.3",
    margin: "0 0 16px",
  },
  text: {
    color: BRAND.muted,
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0 0 16px",
  },
  button: {
    backgroundColor: BRAND.cyan,
    borderRadius: "8px",
    color: BRAND.bg,
    display: "inline-block",
    fontSize: "14px",
    fontWeight: "600" as const,
    padding: "12px 28px",
    textDecoration: "none",
  },
  hr: {
    borderColor: BRAND.border,
    margin: "24px 0",
  },
  logoText: {
    color: BRAND.text,
    fontSize: "18px",
    fontWeight: "700" as const,
    letterSpacing: "0.05em",
  },
  accentText: {
    color: BRAND.cyan,
  },
  footerText: {
    color: BRAND.muted,
    fontSize: "12px",
    lineHeight: "1.5",
    margin: "0",
  },
};

function EmailLayout({
  preview,
  children,
}: {
  preview: string;
  children: React.ReactNode;
}) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={baseStyles.body}>
        <Container style={baseStyles.container}>
          <Section style={baseStyles.header}>
            <Text style={baseStyles.logoText}>
              HUSTLERS{" "}
              <span style={baseStyles.accentText}>HIVE</span>
            </Text>
          </Section>
          <Section style={baseStyles.content}>{children}</Section>
          <Section style={baseStyles.footer}>
            <Text style={baseStyles.footerText}>
              Hustlers Hive — Student Tech Community, Nashik
            </Text>
            <Text style={baseStyles.footerText}>
              This email was sent from the Hustlers Hive admin panel.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// ─── Team Invitation Email ─────────────────────────────────────
export function InvitationEmail({
  recipientName,
  role,
  inviterName,
  acceptUrl,
}: {
  recipientName: string;
  role: string;
  inviterName: string;
  acceptUrl?: string;
}) {
  const displayRole = role.replace(/_/g, " ");
  return (
    <EmailLayout preview={`${inviterName} invited you to join Hustlers Hive as ${displayRole}`}>
      <Heading style={baseStyles.heading}>
        You&apos;re invited to join the team!
      </Heading>
      <Text style={baseStyles.text}>
        Hi {recipientName},
      </Text>
      <Text style={baseStyles.text}>
        <strong style={{ color: BRAND.text }}>{inviterName}</strong> has invited
        you to join <strong style={{ color: BRAND.text }}>Hustlers Hive</strong>{" "}
        as a{" "}
        <strong style={{ color: BRAND.cyan }}>{displayRole}</strong>.
      </Text>
      <Text style={baseStyles.text}>
        Hustlers Hive is a student-driven technology community in Nashik. As part
        of the team, you&apos;ll collaborate on events, projects, and community
        initiatives.
      </Text>
      {acceptUrl && (
        <Section style={{ textAlign: "center", margin: "28px 0" }}>
          <Link href={acceptUrl} style={baseStyles.button}>
            Accept Invitation
          </Link>
        </Section>
      )}
      <Text style={{ ...baseStyles.text, fontSize: "13px" }}>
        If you didn&apos;t expect this invitation, you can safely ignore this
        email.
      </Text>
    </EmailLayout>
  );
}

// ─── Announcement / Broadcast Email ────────────────────────────
export function AnnouncementEmail({
  recipientName,
  subject,
  body,
}: {
  recipientName: string;
  subject: string;
  body: string;
}) {
  const paragraphs = body.split("\n").filter((p) => p.trim());
  return (
    <EmailLayout preview={subject}>
      <Heading style={baseStyles.heading}>{subject}</Heading>
      <Text style={baseStyles.text}>Hi {recipientName},</Text>
      {paragraphs.map((para, i) => (
        <Text key={i} style={baseStyles.text}>
          {para}
        </Text>
      ))}
    </EmailLayout>
  );
}

// ─── Event Reminder Email ──────────────────────────────────────
export function EventReminderEmail({
  recipientName,
  eventTitle,
  eventDate,
  eventLocation,
  eventUrl,
}: {
  recipientName: string;
  eventTitle: string;
  eventDate: string;
  eventLocation?: string;
  eventUrl?: string;
}) {
  return (
    <EmailLayout preview={`Reminder: ${eventTitle} is coming up!`}>
      <Heading style={baseStyles.heading}>Event Reminder</Heading>
      <Text style={baseStyles.text}>Hi {recipientName},</Text>
      <Text style={baseStyles.text}>
        Just a quick reminder that{" "}
        <strong style={{ color: BRAND.cyan }}>{eventTitle}</strong> is coming up!
      </Text>
      <Section
        style={{
          backgroundColor: BRAND.bg,
          borderRadius: "8px",
          border: `1px solid ${BRAND.border}`,
          padding: "20px 24px",
          margin: "20px 0",
        }}
      >
        <Text
          style={{
            color: BRAND.text,
            fontSize: "16px",
            fontWeight: "600",
            margin: "0 0 8px",
          }}
        >
          {eventTitle}
        </Text>
        <Text style={{ ...baseStyles.text, margin: "0 0 4px", fontSize: "14px" }}>
          📅 {eventDate}
        </Text>
        {eventLocation && (
          <Text
            style={{ ...baseStyles.text, margin: "0", fontSize: "14px" }}
          >
            📍 {eventLocation}
          </Text>
        )}
      </Section>
      {eventUrl && (
        <Section style={{ textAlign: "center", margin: "24px 0" }}>
          <Link href={eventUrl} style={baseStyles.button}>
            View Event Details
          </Link>
        </Section>
      )}
      <Text style={baseStyles.text}>
        We look forward to seeing you there!
      </Text>
    </EmailLayout>
  );
}

// ─── Task Assignment Email ─────────────────────────────────────
export function TaskAssignmentEmail({
  recipientName,
  taskTitle,
  taskPriority,
  dueDate,
  assignerName,
}: {
  recipientName: string;
  taskTitle: string;
  taskPriority: string;
  dueDate?: string;
  assignerName: string;
}) {
  const priorityColor =
    taskPriority === "urgent"
      ? "#F87171"
      : taskPriority === "high"
        ? "#FBBF24"
        : BRAND.cyan;

  return (
    <EmailLayout preview={`New task assigned: ${taskTitle}`}>
      <Heading style={baseStyles.heading}>New Task Assigned</Heading>
      <Text style={baseStyles.text}>Hi {recipientName},</Text>
      <Text style={baseStyles.text}>
        <strong style={{ color: BRAND.text }}>{assignerName}</strong> has
        assigned you a new task:
      </Text>
      <Section
        style={{
          backgroundColor: BRAND.bg,
          borderRadius: "8px",
          border: `1px solid ${BRAND.border}`,
          padding: "20px 24px",
          margin: "20px 0",
        }}
      >
        <Text
          style={{
            color: BRAND.text,
            fontSize: "16px",
            fontWeight: "600",
            margin: "0 0 8px",
          }}
        >
          {taskTitle}
        </Text>
        <Text style={{ ...baseStyles.text, margin: "0 0 4px", fontSize: "14px" }}>
          Priority:{" "}
          <strong style={{ color: priorityColor }}>
            {taskPriority.charAt(0).toUpperCase() + taskPriority.slice(1)}
          </strong>
        </Text>
        {dueDate && (
          <Text
            style={{ ...baseStyles.text, margin: "0", fontSize: "14px" }}
          >
            Due: {dueDate}
          </Text>
        )}
      </Section>
      <Text style={baseStyles.text}>
        Please log in to the admin panel to view the full details and get
        started.
      </Text>
    </EmailLayout>
  );
}

// ─── Custom / Compose Email ────────────────────────────────────
export function CustomEmail({
  recipientName,
  subject,
  body,
  ctaLabel,
  ctaUrl,
}: {
  recipientName?: string;
  subject: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const paragraphs = body.split("\n").filter((p) => p.trim());
  return (
    <EmailLayout preview={subject}>
      <Heading style={baseStyles.heading}>{subject}</Heading>
      {recipientName && (
        <Text style={baseStyles.text}>Hi {recipientName},</Text>
      )}
      {paragraphs.map((para, i) => (
        <Text key={i} style={baseStyles.text}>
          {para}
        </Text>
      ))}
      {ctaLabel && ctaUrl && (
        <Section style={{ textAlign: "center", margin: "28px 0" }}>
          <Link href={ctaUrl} style={baseStyles.button}>
            {ctaLabel}
          </Link>
        </Section>
      )}
    </EmailLayout>
  );
}
