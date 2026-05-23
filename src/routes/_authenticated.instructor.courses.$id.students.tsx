import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listCourseStudents } from "@/lib/instructor.functions";

export const Route = createFileRoute("/_authenticated/instructor/courses/$id/students")({
  component: StudentsPage,
});

function StudentsPage() {
  const { id } = Route.useParams();
  const fn = useServerFn(listCourseStudents);
  const { data, isLoading } = useQuery({
    queryKey: ["course-students", id],
    queryFn: () => fn({ data: { course_id: id } }),
  });

  if (isLoading || !data) return <div className="py-10 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">
        স্টুডেন্ট ({data.students.length})
      </h1>
      {data.students.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">কোনো এনরোলমেন্ট নেই।</CardContent></Card>
      ) : (
        <div className="grid gap-2">
          {data.students.map((s) => (
            <Card key={s.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  {s.profile?.avatar_url ? (
                    <img src={s.profile.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-muted" />
                  )}
                  <div>
                    <div className="font-medium">{s.profile?.display_name ?? "স্টুডেন্ট"}</div>
                    <div className="text-xs text-muted-foreground">
                      এনরোল: {new Date(s.enrolled_at).toLocaleDateString("bn-BD")}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">{s.progress_percent}%</span>
                  {s.completed_at && <Badge>সম্পন্ন</Badge>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
