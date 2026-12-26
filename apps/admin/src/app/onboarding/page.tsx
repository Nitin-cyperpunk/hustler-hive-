import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role, status, department")
    .eq("user_id", user.id)
    .single();

  if (!adminUser || adminUser.status !== "invited") {
    redirect("/");
  }

  const { data: invitation } = await supabase
    .from("invitations")
    .select("full_name, role, department")
    .eq("accepted_by", user.id)
    .eq("status", "pending")
    .single();

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-brand-text">
            Welcome to Hustlers Hive
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Complete your profile to get started. You&apos;ve been invited as{" "}
            <span className="font-medium text-brand-cyan">
              {ROLE_LABELS[adminUser.role] ?? adminUser.role}
            </span>
            {adminUser.department && (
              <>
                {" "}
                in{" "}
                <span className="font-medium text-brand-cyan">
                  {DEPT_LABELS[adminUser.department] ?? adminUser.department}
                </span>
              </>
            )}
            .
          </p>
          <p className="mt-3 rounded-lg border border-brand-border bg-brand-surface/50 px-4 py-3 text-left text-sm leading-5 text-brand-muted">
            Finish setting your password and profile details to activate your team account. You can update your profile later from the admin panel.
          </p>
        </div>
        <OnboardingForm
          defaultName={invitation?.full_name ?? user.user_metadata?.full_name ?? ""}
          email={user.email ?? ""}
        />
      </div>
    </div>
  );
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  operations: "Operations",
  social_media: "Social Media",
  creative: "Creative",
  logistics: "Logistics",
  volunteer: "Volunteer",
  member: "Member",
};

const DEPT_LABELS: Record<string, string> = {
  operations: "Operations",
  social_media: "Social Media",
  creative: "Creative",
  logistics: "Logistics",
  general: "General",
};
