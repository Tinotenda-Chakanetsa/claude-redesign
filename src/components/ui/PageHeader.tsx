import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Show a tinted band behind the header (BambooHR-style detail pages). */
  band?: boolean;
  /** Left adornment — avatar, icon tile, etc. */
  adornment?: ReactNode;
  /** Optional content rendered below the title row, inside the band area. */
  meta?: ReactNode;
}

/** Standard page heading with optional band + adornment for detail pages. */
export function PageHeader({
  title,
  description,
  action,
  band,
  adornment,
  meta,
}: PageHeaderProps) {
  if (band) {
    return (
      <div className="relative -mx-4 -mt-6 mb-6 lg:-mx-6">
        <div className="h-32 bg-primary-band" />
        <div className="mx-auto max-w-7xl px-4 lg:px-6">
          <div className="-mt-16 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4 min-w-0">
              {adornment && <div className="shrink-0">{adornment}</div>}
              <div className="min-w-0 pb-2">
                <h1 className="text-2xl font-semibold text-white drop-shadow-sm">
                  {title}
                </h1>
                {description && (
                  <p className="mt-1 text-sm text-white/85">{description}</p>
                )}
                {meta && <div className="mt-2">{meta}</div>}
              </div>
            </div>
            {action && <div className="pb-2">{action}</div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3")}>
      <div className="flex items-start gap-3 min-w-0">
        {adornment && <div className="shrink-0">{adornment}</div>}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
