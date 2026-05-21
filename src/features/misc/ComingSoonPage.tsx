import { useLocation } from "react-router-dom";
import { Rocket } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { NAV_GROUPS } from "@/routes/navigation";

/** Polished placeholder for modules deferred beyond the current MVP. */
export default function ComingSoonPage() {
  const { pathname } = useLocation();
  const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.path === pathname);
  const title = item?.label ?? "This module";

  return (
    <div className="mx-auto max-w-xl py-10">
      <Card>
        <CardBody className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Rocket className="h-7 w-7" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">{title} — coming soon</h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              This module is part of the Bunchly roadmap. The data model,
              navigation and permissions are already in place — the screens
              are on their way.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
