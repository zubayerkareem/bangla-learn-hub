import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  BookOpen,
  DollarSign,
  LifeBuoy,
  Receipt,
  RefreshCcw,
  TrendingUp,
  Users,
} from "lucide-react";

import { getAdminOverview } from "@/lib/admin.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const fetchOverview = useServerFn(getAdminOverview);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => fetchOverview(),
  });

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        ওভারভিউ লোড করা যায়নি: {(error as Error).message}
      </div>
    );
  }

  const c = data?.counts;

  const stats = [
    { label: "মোট ইউজার", value: c?.users, icon: Users, tone: "default" as const },
    { label: "মোট কোর্স", value: c?.courses, icon: BookOpen, tone: "default" as const },
    { label: "এনরোলমেন্ট", value: c?.enrollments, icon: TrendingUp, tone: "default" as const },
    {
      label: "৩০ দিনের আয় (৳)",
      value: data?.revenue30,
      icon: DollarSign,
      tone: "accent" as const,
      currency: true,
    },
  ];

  const alerts = [
    {
      label: "পেন্ডিং অর্ডার",
      value: c?.pendingOrders,
      to: "/admin/orders" as const,
      icon: Receipt,
    },
    {
      label: "রিফান্ড রিকোয়েস্ট",
      value: c?.refundsRequested,
      to: "/admin/refunds" as const,
      icon: RefreshCcw,
    },
    {
      label: "ওপেন সাপোর্ট টিকেট",
      value: c?.openTickets,
      to: "/admin/support" as const,
      icon: LifeBuoy,
    },
    {
      label: "অনুমোদনের অপেক্ষায় কোর্স",
      value: c?.coursesPending,
      to: "/admin/courses/pending" as const,
      icon: BookOpen,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">অ্যাডমিন ড্যাশবোর্ড</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          প্ল্যাটফর্মের সাম্প্রতিক চিত্র এবং দ্রুত অ্যাকশন।
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-2xl border-border">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {s.label}
                </p>
                <p className="mt-2 font-display text-2xl font-bold">
                  {isLoading ? (
                    <Skeleton className="h-7 w-16" />
                  ) : s.currency ? (
                    `৳ ${toBnNumber(Math.round(Number(s.value || 0)))}`
                  ) : (
                    toBnNumber(Number(s.value ?? 0))
                  )}
                </p>
              </div>
              <s.icon className="h-8 w-8 text-muted-foreground/60" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold">দ্রুত অ্যাকশন</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {alerts.map((a) => {
            const n = Number(a.value ?? 0);
            const active = n > 0;
            return (
              <Link
                key={a.label}
                to={a.to}
                className="group rounded-2xl border border-border p-4 transition-colors hover:border-foreground"
              >
                <div className="flex items-center justify-between">
                  <a.icon
                    className={
                      active ? "h-5 w-5 text-foreground" : "h-5 w-5 text-muted-foreground"
                    }
                  />
                  {active ? (
                    <Badge className="rounded-full bg-foreground text-background">
                      {toBnNumber(n)}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="rounded-full">
                      ০
                    </Badge>
                  )}
                </div>
                <p className="mt-3 text-sm font-medium">{a.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground group-hover:text-foreground">
                  দেখুন →
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      <Card className="rounded-2xl border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">সাম্প্রতিক অর্ডার</CardTitle>
          <Link
            to="/admin/orders"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            সব দেখুন →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : data?.recentOrders.length ? (
            <div className="divide-y divide-border">
              {data.recentOrders.map((o: any) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      #{o.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.placed_at).toLocaleString("bn-BD")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant={
                        o.status === "paid"
                          ? "default"
                          : o.status === "pending"
                          ? "outline"
                          : "secondary"
                      }
                      className="rounded-full"
                    >
                      {o.status}
                    </Badge>
                    <span className="font-medium">
                      ৳ {toBnNumber(Math.round(Number(o.total)))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <AlertTriangle className="h-4 w-4" />
              কোনো অর্ডার নেই।
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
