import { type LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-brand-border py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-surface">
        <Icon className="h-6 w-6 text-brand-muted" />
      </div>
      <h3 className="mt-4 text-sm font-medium text-brand-text">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-brand-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
