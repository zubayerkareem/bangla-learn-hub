import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Calendar, Clock, ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyUpcomingClasses } from "@/lib/live-classes.functions";

export const Route = createFileRoute("/_authenticated/dashboard/live-classes")({
  component: LiveClassesPage,
});

function LiveClassesPage() {
  const fetchList = useServerFn(listMyUpcomingClasses);
  const { data, isLoading } = useQuery({
    queryKey: ["my-live-classes"],
    queryFn: () => fetchList(),
  });

  if (isLoading) return <div className="p-8 text-muted-foreground">লোড হচ্ছে…</div>;

  const courseMap = new Map((data?.courses ?? []).map((c) => [c.id, c]));
  const now = Date.now();
  const upcoming = (data?.classes ?? []).filter((c) => new Date(c.scheduled_at).getTime() >= now);
  const past = (data?.classes ?? []).filter((c) => new Date(c.scheduled_at).getTime() < now);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 md:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">লাইভ ক্লাস</h1>
        <p className="text-sm text-muted-foreground">আপনার নথিভুক্ত কোর্সের আসন্ন লাইভ সেশনসমূহ।</p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">আসন্ন ({upcoming.length})</h2>
        {!upcoming.length ? (
          <Card className="rounded-2xl">
            <CardContent className="py-12 text-center text-muted-foreground">
              এই মুহূর্তে কোনো লাইভ ক্লাস নির্ধারিত নেই।
            </CardContent>
          </Card>
        ) : (
          upcoming.map((c) => <ClassCard key={c.id} c={c} course={courseMap.get(c.course_id)} upcoming />)
        )}
      </section>

      {past.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold">শেষ হয়েছে</h2>
          {past.slice(0, 10).map((c) => (
            <ClassCard key={c.id} c={c} course={courseMap.get(c.course_id)} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function ClassCard({
  c,
  course,
  upcoming,
}: {
  c: {
    id: string;
    title: string;
    description: string | null;
    scheduled_at: string;
    duration_minutes: number;
    meeting_url: string | null;
    status: string;
  };
  course?: { slug: string; title: string };
  upcoming?: boolean;
}) {
  const when = new Date(c.scheduled_at);
  return (
    <Card className="rounded-2xl">
      <CardContent className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {course ? (
              <Link to="/courses/$slug" params={{ slug: course.slug }} className="hover:underline">
                {course.title}
              </Link>
            ) : null}
            <Badge variant="outline" className="text-[10px]">
              {c.status}
            </Badge>
          </div>
          <h3 className="font-display text-lg font-semibold">{c.title}</h3>
          {c.description ? <p className="text-sm text-muted-foreground">{c.description}</p> : null}
          <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" /> {when.toLocaleString("bn-BD")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> {c.duration_minutes} মিনিট
            </span>
          </div>
        </div>
        {upcoming && c.meeting_url ? (
          <Button asChild>
            <a href={c.meeting_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" /> যোগ দিন
            </a>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
