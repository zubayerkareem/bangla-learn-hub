import { useQueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getLessonForPlayer, markLessonComplete } from "@/lib/lessons.functions";
import { toBnNumber } from "@/lib/bn-number";

const lessonQuery = (slug: string, lessonId: string) =>
  queryOptions({
    queryKey: ["lesson", slug, lessonId],
    queryFn: () => getLessonForPlayer({ data: { slug, lessonId } }),
  });

export const Route = createFileRoute(
  "/_authenticated/dashboard/courses/$slug/lesson/$lessonId",
)({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(lessonQuery(params.slug, params.lessonId)),
  head: () => ({ meta: [{ title: "লেসন — শিক্ষাপথ" }] }),
  component: LessonPlayerPage,
});

function getYouTubeId(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) return u.searchParams.get("v");
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
  } catch {
    /* noop */
  }
  return null;
}

function LessonPlayerPage() {
  const { slug, lessonId } = Route.useParams();
  const { data } = useSuspenseQuery(lessonQuery(slug, lessonId));
  const navigate = useNavigate();
  const qc = useQueryClient();
  const completeFn = useServerFn(markLessonComplete);
  const [marking, setMarking] = useState(false);

  const { course, lesson, prev, next, progress, totalLessons, currentIndex } = data;
  const isCompleted = !!progress?.completed_at;
  const youtubeId = getYouTubeId(lesson.video_url);

  const onComplete = async () => {
    setMarking(true);
    try {
      await completeFn({
        data: { course_id: course.id, lesson_id: lesson.id },
      });
      await qc.invalidateQueries({ queryKey: ["lesson", slug, lessonId] });
      await qc.invalidateQueries({ queryKey: ["dashboard-course", slug] });
      await qc.invalidateQueries({ queryKey: ["my-enrollments"] });
      await qc.invalidateQueries({ queryKey: ["dashboard-overview"] });
      toast.success("লেসন সম্পন্ন!");
      if (next) {
        navigate({
          to: "/dashboard/courses/$slug/lesson/$lessonId",
          params: { slug, lessonId: next.id },
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard/courses/$slug"
          params={{ slug }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {course.title}
        </Link>
        <span className="text-xs text-muted-foreground">
          লেসন {toBnNumber(currentIndex)} / {toBnNumber(totalLessons)}
        </span>
      </div>

      <Card className="overflow-hidden rounded-2xl border-border shadow-none">
        <div className="aspect-video w-full bg-black">
          {youtubeId ? (
            <iframe
              title={lesson.title}
              src={`https://www.youtube.com/embed/${youtubeId}`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : lesson.video_url ? (
            <video
              src={lesson.video_url}
              controls
              className="h-full w-full"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-sm text-muted-foreground">
              এই লেসনে কোনো ভিডিও নেই
            </div>
          )}
        </div>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold">{lesson.title}</h1>
            </div>
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-foreground/30 bg-muted px-3 py-1 text-xs font-medium">
                <Check className="h-3 w-3" />
                সম্পন্ন
              </span>
            ) : null}
          </div>

          {lesson.content ? (
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm text-muted-foreground">
              {lesson.content}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={!prev}
              onClick={() =>
                prev &&
                navigate({
                  to: "/dashboard/courses/$slug/lesson/$lessonId",
                  params: { slug, lessonId: prev.id },
                })
              }
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              পূর্ববর্তী
            </Button>

            <Button
              onClick={onComplete}
              disabled={marking}
              className="rounded-xl"
            >
              {marking
                ? "..."
                : isCompleted
                  ? next
                    ? "পরবর্তী লেসন"
                    : "সম্পন্ন"
                  : "সম্পন্ন চিহ্নিত করুন"}
              {next ? <ArrowRight className="ml-1 h-4 w-4" /> : null}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
