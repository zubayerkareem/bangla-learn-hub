import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, Play } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { getCoursePlayer } from "@/lib/lessons.functions";
import { toBnNumber } from "@/lib/bn-number";

const courseQuery = (slug: string) =>
  queryOptions({
    queryKey: ["dashboard-course", slug],
    queryFn: () => getCoursePlayer({ data: { slug } }),
  });

export const Route = createFileRoute("/_authenticated/dashboard/courses/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(courseQuery(params.slug)),
  head: ({ params }) => ({ meta: [{ title: `${params.slug} — কোর্স` }] }),
  component: CoursePlayerPage,
});

function formatMin(seconds: number) {
  return Math.max(1, Math.round(seconds / 60));
}

function CoursePlayerPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(courseQuery(slug));
  const { course, sections, enrollment } = data;

  const total = sections.reduce((s, sec) => s + sec.lessons.length, 0);
  const done = sections.reduce(
    (s, sec) => s + sec.lessons.filter((l) => l.completed).length,
    0,
  );

  const firstUncompleted = sections
    .flatMap((s) => s.lessons)
    .find((l) => !l.completed);

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden rounded-2xl border-border shadow-none">
        <div className="grid gap-0 md:grid-cols-[1fr_320px]">
          <div className="p-6 md:p-8">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              আমার কোর্স
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold md:text-3xl">
              {course.title}
            </h1>
            {course.subtitle ? (
              <p className="mt-2 text-sm text-muted-foreground">{course.subtitle}</p>
            ) : null}

            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>অগ্রগতি</span>
                <span>
                  {toBnNumber(done)} / {toBnNumber(total)} লেসন (
                  {toBnNumber(enrollment?.progress_percent ?? 0)}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-foreground transition-all"
                  style={{ width: `${enrollment?.progress_percent ?? 0}%` }}
                />
              </div>
            </div>

            {firstUncompleted ? (
              <Link
                to="/dashboard/courses/$slug/lesson/$lessonId"
                params={{ slug, lessonId: firstUncompleted.id }}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                <Play className="h-4 w-4" />
                {done > 0 ? "চালিয়ে যান" : "শুরু করুন"}
              </Link>
            ) : null}
          </div>
          {course.thumbnail_url ? (
            <div className="aspect-[16/10] bg-muted md:aspect-auto">
              <img
                src={course.thumbnail_url}
                alt={course.title}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}
        </div>
      </Card>

      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold">কারিকুলাম</h2>
        {sections.length === 0 ? (
          <Card className="rounded-2xl border-border shadow-none">
            <CardContent className="p-6 text-sm text-muted-foreground">
              এই কোর্সে এখনো কোনো কন্টেন্ট নেই।
            </CardContent>
          </Card>
        ) : (
          sections.map((sec, idx) => (
            <Card key={sec.id} className="rounded-2xl border-border shadow-none">
              <CardContent className="p-0">
                <div className="border-b border-border px-5 py-3">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    সেকশন {toBnNumber(idx + 1)}
                  </p>
                  <h3 className="font-display text-base font-semibold">
                    {sec.title}
                  </h3>
                </div>
                <ul className="divide-y divide-border">
                  {sec.lessons.length === 0 ? (
                    <li className="px-5 py-4 text-sm text-muted-foreground">
                      কোনো লেসন নেই
                    </li>
                  ) : (
                    sec.lessons.map((l, i) => (
                      <li key={l.id}>
                        <Link
                          to="/dashboard/courses/$slug/lesson/$lessonId"
                          params={{ slug, lessonId: l.id }}
                          className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                        >
                          <span
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs ${
                              l.completed
                                ? "border-foreground bg-foreground text-background"
                                : "border-border text-muted-foreground"
                            }`}
                          >
                            {l.completed ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              toBnNumber(i + 1)
                            )}
                          </span>
                          <span className="flex-1 text-sm font-medium">
                            {l.title}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {toBnNumber(formatMin(l.duration_seconds))} মিনিট
                          </span>
                        </Link>
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
