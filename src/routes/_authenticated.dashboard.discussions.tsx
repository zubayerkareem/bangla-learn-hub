import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Pin } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { listMyDiscussionFeed } from "@/lib/discussions.functions";

export const Route = createFileRoute("/_authenticated/dashboard/discussions")({
  component: DiscussionsPage,
});

function DiscussionsPage() {
  const fetchFeed = useServerFn(listMyDiscussionFeed);
  const { data, isLoading } = useQuery({
    queryKey: ["my-discussions"],
    queryFn: () => fetchFeed(),
  });

  if (isLoading) return <div className="p-8 text-muted-foreground">লোড হচ্ছে…</div>;

  const courseMap = new Map((data?.courses ?? []).map((c) => [c.id, c]));

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">আলোচনা</h1>
        <p className="text-sm text-muted-foreground">
          আপনার কোর্সের সাম্প্রতিক প্রশ্ন ও আলোচনা।
        </p>
      </div>

      {!data?.discussions.length ? (
        <Card className="rounded-2xl">
          <CardContent className="py-16 text-center text-muted-foreground">
            এখনো কোনো আলোচনা শুরু হয়নি। কোনো কোর্সে গিয়ে নতুন প্রশ্ন করুন।
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.discussions.map((d) => {
            const course = courseMap.get(d.course_id);
            return (
              <Card key={d.id} className="rounded-2xl transition hover:border-foreground/40">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {d.is_pinned ? <Pin className="h-3 w-3" /> : null}
                    {course ? (
                      <Link to="/courses/$slug" params={{ slug: course.slug }} className="hover:underline">
                        {course.title}
                      </Link>
                    ) : null}
                    <span>·</span>
                    <span>{new Date(d.created_at).toLocaleDateString("bn-BD")}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold">{d.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{d.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
