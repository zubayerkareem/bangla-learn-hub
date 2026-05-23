import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookOpen, GraduationCap, Receipt, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyEnrollments } from "@/lib/enrollment.functions";
import { listMyOrders } from "@/lib/checkout.functions";
import { toBnNumber } from "@/lib/bn-number";

const overviewQuery = queryOptions({
  queryKey: ["dashboard-overview"],
  queryFn: async () => {
    const [enr, ord] = await Promise.all([listMyEnrollments(), listMyOrders()]);
    return { enrollments: enr.items, orders: ord.orders };
  },
});

export const Route = createFileRoute("/_authenticated/dashboard/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  head: () => ({ meta: [{ title: "ড্যাশবোর্ড — শিক্ষাপথ" }] }),
  component: DashboardHome,
});

function DashboardHome() {
  const { data } = useSuspenseQuery(overviewQuery);
  const totalCourses = data.enrollments.length;
  const completed = data.enrollments.filter((e) => e.progress_percent >= 100).length;
  const avgProgress = totalCourses
    ? Math.round(
        data.enrollments.reduce((s, e) => s + e.progress_percent, 0) / totalCourses,
      )
    : 0;
  const totalOrders = data.orders.length;

  const stats = [
    { label: "এনরোল্ড কোর্স", value: totalCourses, icon: BookOpen },
    { label: "চলমান অগ্রগতি", value: `${avgProgress}%`, icon: TrendingUp },
    { label: "সম্পন্ন", value: completed, icon: GraduationCap },
    { label: "অর্ডার", value: totalOrders, icon: Receipt },
  ];

  const continueLearning = data.enrollments.slice(0, 3);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">স্বাগতম</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          আজ কী শিখবেন?
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-2xl border-border shadow-none">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-muted">
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="font-display text-xl font-bold">
                  {typeof s.value === "number" ? toBnNumber(s.value) : s.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">চালিয়ে যান</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/dashboard/courses">সব দেখুন</Link>
          </Button>
        </div>
        {continueLearning.length === 0 ? (
          <Card className="rounded-2xl border-border shadow-none">
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                এখনো কোনো কোর্সে এনরোল করেননি।
              </p>
              <Button asChild className="rounded-xl">
                <Link to="/courses">কোর্স ব্রাউজ করুন</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueLearning.map((item) =>
              item.course ? (
                <Card
                  key={item.enrollment_id}
                  className="overflow-hidden rounded-2xl border-border shadow-none transition-colors hover:border-foreground/40"
                >
                  <Link to="/dashboard/courses/$slug" params={{ slug: item.course.slug }}>
                    <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                      {item.course.thumbnail_url ? (
                        <img
                          src={item.course.thumbnail_url}
                          alt={item.course.title}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <CardContent className="space-y-3 p-5">
                      <h3 className="font-display text-base font-semibold leading-snug line-clamp-2">
                        {item.course.title}
                      </h3>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-foreground transition-all"
                          style={{ width: `${item.progress_percent}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {toBnNumber(item.progress_percent)}% সম্পন্ন
                      </p>
                    </CardContent>
                  </Link>
                </Card>
              ) : null,
            )}
          </div>
        )}
      </div>
    </div>
  );
}
