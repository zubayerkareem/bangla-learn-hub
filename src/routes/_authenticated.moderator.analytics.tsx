import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getAdminOverview } from "@/lib/admin.functions";
import { Card, CardContent } from "@/components/ui/card";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/_authenticated/moderator/analytics")({
  component: ModAnalytics,
});

function ModAnalytics() {
  const fn = useServerFn(getAdminOverview);
  const { data, isLoading } = useQuery({ queryKey: ["mod", "overview"], queryFn: () => fn() });
  const c = data?.counts;
  const items = [
    { label: "মোট কোর্স", value: c?.courses },
    { label: "অপেক্ষমাণ", value: c?.coursesPending },
    { label: "ইউজার", value: c?.users },
    { label: "ওপেন টিকেট", value: c?.openTickets },
  ];
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold">অ্যানালিটিক্স</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((s) => (
          <Card key={s.label} className="rounded-2xl"><CardContent className="p-4">
            <p className="text-xs uppercase text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-xl font-bold">{isLoading ? "—" : toBnNumber(Number(s.value ?? 0))}</p>
          </CardContent></Card>
        ))}
      </div>
    </div>
  );
}
