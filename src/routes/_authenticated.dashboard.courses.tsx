import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyEnrollments } from "@/lib/enrollment.functions";
import { toBnNumber } from "@/lib/bn-number";

const myCoursesQuery = queryOptions({
  queryKey: ["my-enrollments"],
  queryFn: () => listMyEnrollments(),
});

export const Route = createFileRoute("/_authenticated/dashboard/courses")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myCoursesQuery),
  head: () => ({ meta: [{ title: "আমার কোর্স — শিক্ষাপথ" }] }),
  component: MyCoursesPage,
});

function MyCoursesPage() {
  const { data } = useSuspenseQuery(myCoursesQuery);
  const items = data.items;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">আমার কোর্স</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {toBnNumber(items.length)} টি কোর্সে এনরোল্ড
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="rounded-2xl border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-4 p-12 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">এখনো কোনো কোর্সে এনরোল করেননি।</p>
            <Button asChild className="rounded-xl">
              <Link to="/courses">কোর্স ব্রাউজ করুন</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) =>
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
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>অগ্রগতি</span>
                        <span>{toBnNumber(item.progress_percent)}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-foreground transition-all"
                          style={{ width: `${item.progress_percent}%` }}
                        />
                      </div>
                    </div>
                    <Badge variant="outline" className="rounded-full text-[10px]">
                      চালিয়ে যান
                    </Badge>
                  </CardContent>
                </Link>
              </Card>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
