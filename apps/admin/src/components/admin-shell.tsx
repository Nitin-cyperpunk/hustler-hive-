"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  FolderKanban,
  Images,
  Settings,
  Hexagon,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeft,
  Users,
  ScrollText,
  Award,
  CheckSquare,
  Megaphone,
  Palette,
  Wallet,
  UserCircle,
  Mail,
  BookOpen,
} from "lucide-react";
import type { AdminSession } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Overview", href: "/" },
  { icon: UserCircle, label: "My Profile", href: "/profile" },
  { icon: CheckSquare, label: "Tasks", href: "/tasks", permission: "tasks.view_assigned" },
  { icon: Calendar, label: "Events", href: "/events", permission: "events.view" },
  { icon: FolderKanban, label: "Projects", href: "/projects", permission: "projects.view" },
  { icon: Megaphone, label: "Social Media", href: "/social-media", permission: "social.view" },
  { icon: Palette, label: "Creative Assets", href: "/creative-assets", permission: "creative.view" },
  { icon: Images, label: "Gallery", href: "/gallery", permission: "gallery.view" },
  { icon: Award, label: "Certificates", href: "/certificates", permission: "certificates.view" },
  { icon: Wallet, label: "Finance", href: "/finance", permission: "budgets.view" },
  { icon: Mail, label: "Email", href: "/email", minRole: "admin" as const },
  { icon: Users, label: "Team & Access", href: "/team", minRole: "admin" as const },
  { icon: Settings, label: "Settings", href: "/settings", minRole: "admin" as const, permission: "settings.manage" },
  { icon: ScrollText, label: "Audit Logs", href: "/audit-logs", permission: "audit_logs.view" },
];

function getPageGuide(pathname: string): string {
  if (pathname === "/") return "Overview brings together key activity and shortcuts. Use the cards to spot work that needs attention and open the related section.";
  if (pathname === "/profile") return "Your profile helps teammates identify and contact you. Update your details and save to keep them current.";
  if (pathname === "/tasks/new") return "Create a task with a clear owner, deadline, and priority. Save it to add the work to the team task list.";
  if (/^\/tasks\/[^/]+$/.test(pathname)) return "Use this page to follow one task through completion. Update its status, add progress in comments, or reassign it if you have access.";
  if (pathname === "/tasks") return "Track assigned and available work here. Open a task to update progress, or claim it when it is open to volunteers.";
  if (pathname === "/events/new") return "Create an event listing with its schedule and details. Save it as a draft, then publish it when the information is ready for the public site.";
  if (/^\/events\/[^/]+\/edit$/.test(pathname)) return "Update this event’s information, schedule, and media. Save your changes and publish the event when it is ready to appear publicly.";
  if (pathname === "/events") return "Manage events shown on the community site. Create an event, edit its details, and publish it when it is ready.";
  if (pathname === "/projects/new") return "Add a project so visitors can learn about the team’s work. Fill in its summary and links, then publish it when ready.";
  if (/^\/projects\/[^/]+\/edit$/.test(pathname)) return "Update this project’s description, links, and visibility. Save changes and publish when the project is ready for visitors.";
  if (pathname === "/projects") return "Manage projects featured on the community site. Add a project, keep its links current, and publish it when ready.";
  if (pathname === "/social-media/new") return "Draft a social post for the selected platforms. Add the copy and schedule or submit it for review before publishing.";
  if (pathname === "/social-media") return "Plan and review social posts in one place. Create a draft, check its platform and schedule, then publish or mark it complete.";
  if (pathname === "/creative-assets") return "Store and review creative files for events and campaigns. Upload an asset, link it to an event if useful, and submit it for approval.";
  if (pathname === "/gallery") return "Add photos to the public Gallery. Upload an image, add useful alt text or a caption, then choose Published and save; drafts stay admin-only.";
  if (pathname === "/certificates/issue") return "Generate certificates for event participants. Choose a template, enter recipient details, review the batch, and issue it when correct.";
  if (pathname === "/certificates/templates/new") return "Create a reusable certificate design. Add the background and field positions, then save the template for future batches.";
  if (/^\/certificates\/templates\/[^/]+\/edit$/.test(pathname)) return "Adjust this certificate template’s artwork and text placement. Save and preview it before using it for an issuance batch.";
  if (pathname === "/certificates/templates") return "Manage reusable certificate designs. Create or edit a template here, then select it when issuing certificates.";
  if (/^\/certificates\/batches\/[^/]+$/.test(pathname)) return "Review the recipients and certificates in this batch. Download issued files or revoke a certificate if you have permission.";
  if (pathname === "/certificates") return "Find issued certificate batches and their status. Open a batch to review recipients, download certificates, or manage revocations.";
  if (pathname === "/finance/budgets/new") return "Record an event budget by category and proposed amount. Submit it for review so spending can be tracked against the plan.";
  if (pathname === "/finance/expenses/new") return "Submit an event expense with its amount and receipt. Add clear details so the reviewer can verify and process it.";
  if (pathname === "/finance") return "Track event budgets and submitted expenses. Review pending items, record new transactions, and approve or reject requests you’re allowed to review.";
  if (pathname === "/email") return "Send team updates and event reminders. Select recipients, review the message, and send when the details are correct.";
  if (pathname === "/team") return "Manage team access, roles, and invitations. Invite a person with the right role, then review their status and update access as needed.";
  if (pathname === "/settings") return "Manage public site content and community links. Edit the fields you want visitors to see, then save your changes.";
  if (pathname === "/audit-logs") return "Review a record of administrative changes. Use the entries to see who performed an action and when it happened.";
  return "Use this page to review and manage this part of Hustlers Hive. Make your changes here, then save or publish them when they’re ready.";
}

export function AdminShell({
  session,
  children,
}: {
  session: AdminSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  const roleHierarchy: Record<string, number> = {
    member: 0, volunteer: 1, logistics: 2, creative: 2, social_media: 2,
    operations: 3, admin: 4, super_admin: 5,
  };
  const userLevel = roleHierarchy[session.role] ?? 0;

  const visibleItems = navItems.filter((item) => {
    if ((item as { minRole?: string }).minRole) {
      const needed = roleHierarchy[(item as { minRole: string }).minRole] ?? 0;
      if (userLevel < needed) return false;
    }
    if ((item as { permission?: string }).permission) {
      if (!session.permissions.includes((item as { permission: string }).permission)) return false;
    }
    return true;
  });

  const pageTitle = visibleItems.find((n) => isActive(n.href))?.label ?? "Dashboard";

  const sidebarNav = (
    <div className="flex flex-col h-full">
      <div className={cn("flex h-14 items-center gap-2 border-b border-brand-border px-4", collapsed && "justify-center px-2")}>
        <Hexagon className="h-5 w-5 text-brand-cyan shrink-0" />
        {!collapsed && (
          <span className="text-sm font-bold tracking-tight">
            <span className="text-brand-cyan">HH</span>{" "}
            <span className="text-brand-muted">Admin</span>
          </span>
        )}
      </div>

      <div className="mt-3 flex-1 space-y-1 px-2">
        {visibleItems.map((item) => {
          const active = isActive(item.href);
          const linkContent = (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-cyan/10 text-brand-cyan"
                  : "text-brand-muted hover:bg-brand-surface hover:text-brand-text",
                collapsed && "justify-center px-2"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && item.label}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }
          return linkContent;
        })}
      </div>

      <Separator />
      <div className="p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-muted transition-colors hover:bg-brand-surface hover:text-brand-text",
                collapsed && "justify-center px-2"
              )}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-cyan/10 text-xs font-bold text-brand-cyan shrink-0">
                {session.email[0]?.toUpperCase()}
              </div>
              {!collapsed && (
                <span className="flex-1 truncate text-left text-xs">{session.email}</span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={collapsed ? "right" : "top"} align="start" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium text-brand-text truncate">{session.email}</p>
                <p className="text-xs text-brand-muted capitalize">{session.role.replace(/_/g, " ")}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form action={signOut} className="w-full">
                <button type="submit" className="flex w-full items-center gap-2 text-brand-error">
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex min-h-screen bg-brand-bg">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "hidden shrink-0 border-r border-brand-border bg-brand-bg-secondary transition-all duration-200 lg:block",
            collapsed ? "w-14" : "w-56"
          )}
        >
          {sidebarNav}
        </aside>

        {/* Mobile sheet */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-64 bg-brand-bg-secondary p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            {sidebarNav}
          </SheetContent>
        </Sheet>

        {/* Main content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="flex h-14 items-center gap-3 border-b border-brand-border bg-brand-bg-secondary/50 px-4 lg:px-6">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open menu</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex"
            >
              {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              <span className="sr-only">{collapsed ? "Expand" : "Collapse"} sidebar</span>
            </Button>
            <h1 className="text-sm font-semibold text-brand-text">{pageTitle}</h1>
          </header>

          <main className="flex-1 p-4 lg:p-6">
            <div className="mb-5 flex gap-3 rounded-lg border border-brand-border bg-brand-surface/50 px-4 py-3">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-cyan">Purpose &amp; quick guide</p>
                <p className="mt-1 text-sm leading-5 text-brand-muted">{getPageGuide(pathname)}</p>
              </div>
            </div>
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
