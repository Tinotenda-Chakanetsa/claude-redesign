import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { NAV_GROUPS } from "@/routes/navigation";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/cn";

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
        B
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold tracking-tight">Bunchly</p>
        <p className="text-[10px] text-muted-foreground">HR, made human</p>
      </div>
    </div>
  );
}

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-sidebar-border bg-sidebar",
          "transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border">
          <Logo />
          <button
            className="mr-3 rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 pb-6 pt-5">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter(
              (item) => !item.permission || hasPermission(item.permission),
            );
            if (items.length === 0) return null;
            return (
              <div key={group.heading}>
                <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
                  {group.heading}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                          "text-sidebar-foreground transition-colors",
                          isActive
                            ? "bg-primary-soft text-primary"
                            : "hover:bg-muted hover:text-foreground",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary" />
                          )}
                          <item.icon className={cn("h-[18px] w-[18px] shrink-0", isActive && "text-primary")} />
                          <span className="truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
