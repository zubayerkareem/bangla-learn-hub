import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getAdminOverview } from "@/lib/admin.functions";
import { Card, CardContent } from "@/components/ui/card";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/_authenticated/admin/stats")({
  component: StatsPage,
});

function StatsPage() {
  const fn = useServerFn(getAdminOverview);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "stats"], queryFn: () => fn() });
  const c = data?.counts;
  const items = [
    { label: "মোট ইউজার", value: c?.users },
    { label: "মোট কোর্স", value: c?.courses },
    { label: "অনুমোদনের অপেক্ষায়", value: c?.coursesPending },
    { label: "এনরোলমেন্ট", value: c?.enrollments },
    { label: "৩০ দিনের অর্ডার", value: c?.orders30 },
    { label: "পেন্ডিং অর্ডার", value: c?.pendingOrders },
    { label: "ওপেন টিকেট", value: c?.openTickets },
    { label: "রিফান্ড রিকোয়েস্ট", value: c?.refundsRequested },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">প্ল্যাটফর্ম স্ট্যাটস</h1>
        <p className="text-sm text-muted-foreground">রিয়েল-টাইম সংখ্যা।</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((s) => (
          <Card key={s.label} className="rounded-2xl">
            <CardContent className="p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className="mt-2 font-display text-2xl font-bold">
                {isLoading ? "—" : toBnNumber(Number(s.value ?? 0))}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
