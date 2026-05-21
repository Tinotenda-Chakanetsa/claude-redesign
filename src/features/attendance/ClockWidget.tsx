import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, LogIn, LogOut } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { attendanceService } from "@/services/attendance";
import { getErrorMessage } from "@/services/apiClient";
import { attendanceStatusTone, fmtMinutes, fmtTime } from "./labels";

interface Props {
  /** Called after a successful clock action so sibling tables can refetch. */
  onChanged: () => void;
}

/** A clock in / clock out card driven by `/attendance-records/today/`. */
export function ClockWidget({ onChanged }: Props) {
  const [shift, setShift] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const todayQuery = useQuery({
    queryKey: ["attendance", "today"],
    queryFn: () => attendanceService.today(),
  });

  const record = todayQuery.data?.record ?? null;
  const shiftOptions = useMemo(
    () => [
      { value: "", label: "No shift" },
      ...(todayQuery.data?.shifts ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)})`,
      })),
    ],
    [todayQuery.data],
  );

  const clockedIn = Boolean(record?.clock_in);
  const clockedOut = Boolean(record?.clock_out);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      await todayQuery.refetch();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to record your attendance."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4 pt-5">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">
            Today&apos;s attendance
          </h2>
          {record && (
            <Badge tone={attendanceStatusTone(record.status)}>
              {record.status_display}
            </Badge>
          )}
        </div>

        {todayQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="flex flex-wrap items-end gap-6">
            <div className="text-sm">
              <p className="text-muted-foreground">Clock in</p>
              <p className="text-lg font-semibold text-foreground">
                {fmtTime(record?.clock_in)}
              </p>
            </div>
            <div className="text-sm">
              <p className="text-muted-foreground">Clock out</p>
              <p className="text-lg font-semibold text-foreground">
                {fmtTime(record?.clock_out)}
              </p>
            </div>
            <div className="text-sm">
              <p className="text-muted-foreground">Worked</p>
              <p className="text-lg font-semibold text-foreground">
                {fmtMinutes(record?.worked_minutes)}
              </p>
            </div>

            <div className="ml-auto flex items-end gap-3">
              {!clockedIn && (
                <div className="w-48">
                  <Select
                    label="Shift"
                    options={shiftOptions}
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                  />
                </div>
              )}
              {!clockedIn && (
                <Button
                  loading={busy}
                  onClick={() =>
                    run(() => attendanceService.clockIn(shift || undefined))
                  }
                >
                  <LogIn className="h-4 w-4" />
                  Clock in
                </Button>
              )}
              {clockedIn && !clockedOut && (
                <Button
                  loading={busy}
                  onClick={() => run(() => attendanceService.clockOut())}
                >
                  <LogOut className="h-4 w-4" />
                  Clock out
                </Button>
              )}
              {clockedIn && clockedOut && (
                <p className="text-sm font-medium text-success">
                  Day complete — {fmtMinutes(record?.worked_minutes)} worked
                </p>
              )}
            </div>
          </div>
        )}

        {record?.is_late && (
          <p className="text-sm text-warning">
            Clocked in {record.late_minutes} min late.
          </p>
        )}
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
