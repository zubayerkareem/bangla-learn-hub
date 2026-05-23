import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getAdminAnalytics } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const fn = useServerFn(getAdminAnalytics);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "analytics"], queryFn: () => fn() });
  const series = data?.series ?? [];
  const max = Math.max(1, ...series.map((s) => s.revenue));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">অ্যানালিটিক্স</h1>
        <p className="text-sm text-muted-foreground">গত ৩০ দিনের পরিসংখ্যান।</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl"><CardContent className="p-5">
          <p className="text-xs uppercase text-muted-foreground">আয় (৳)</p>
          <p className="mt-2 font-display text-2xl font-bold">{isLoading ? "—" : toBnNumber(Math.round(data?.totals.revenue ?? 0))}</p>
        </CardContent></Card>
        <Card className="rounded-2xl"><CardContent className="p-5">
          <p className="text-xs uppercase text-muted-foreground">অর্ডার</p>
          <p className="mt-2 font-display text-2xl font-bold">{isLoading ? "—" : toBnNumber(data?.totals.orders ?? 0)}</p>
        </CardContent></Card>
        <Card className="rounded-2xl"><CardContent className="p-5">
          <p className="text-xs uppercase text-muted-foreground">এনরোলমেন্ট</p>
          <p className="mt-2 font-display text-2xl font-bold">{isLoading ? "—" : toBnNumber(data?.totals.enrollments ?? 0)}</p>
        </CardContent></Card>
      </div>

      <Card className="rounded-2xl"><CardContent className="p-6">
        <h2 className="mb-4 font-display text-base font-semibold">দৈনিক আয়</h2>
        {series.length === 0 ? (
          <p className="text-sm text-muted-foreground">কোনো ডেটা নেই।</p>
        ) : (
          <div className="flex h-48 items-end gap-1">
            {series.map((s) => (
              <div key={s.date} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t bg-foreground" style={{ height: `${(s.revenue / max) * 100}%`, minHeight: s.revenue ? 4 : 0 }} title={`${s.date}: ৳${Math.round(s.revenue)}`} />
                <span className="text-[9px] text-muted-foreground">{s.date.slice(8)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent></Card>

      <Card className="rounded-2xl"><CardContent className="p-6">
        <h2 className="mb-4 font-display text-base font-semibold">সাম্প্রতিক কোর্স</h2>
        <ul className="space-y-2 text-sm">
          {(data?.topCourses ?? []).map((c: any) => (
            <li key={c.id} className="flex justify-between border-b border-border pb-2">
              <span>{c.title}</span>
              <span className="text-xs text-muted-foreground">{c.status}</span>
            </li>
          ))}
        </ul>
      </CardContent></Card>
    </div>
  );
}
