import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Plus, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyCourses } from "@/lib/instructor.functions";

const q = queryOptions({
  queryKey: ["instructor-courses"],
  queryFn: () => listMyCourses(),
});

export const Route = createFileRoute("/_authenticated/instructor/courses")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: MyCoursesPage,
});

function MyCoursesPage() {
  const { data } = useSuspenseQuery(q);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">আমার কোর্স</h1>
        <Button asChild>
          <Link to="/instructor/courses/new">
            <Plus className="mr-2 h-4 w-4" /> নতুন কোর্স
          </Link>
        </Button>
      </div>

      {data.courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-muted-foreground">এখনো কোনো কোর্স তৈরি করেননি।</p>
            <Button asChild>
              <Link to="/instructor/courses/new">প্রথম কোর্স তৈরি করুন</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {data.courses.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold">{c.title}</h3>
                    <Badge variant={c.status === "published" ? "default" : "outline"}>
                      {c.status}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-4 w-4" /> {c.students} স্টুডেন্ট
                    </span>
                    <span>৳ {Number(c.price).toLocaleString("bn-BD")}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/instructor/courses/$id/edit"
                      params={{ id: c.id }}
                    >
                      সম্পাদনা
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/instructor/courses/$id/students"
                      params={{ id: c.id }}
                    >
                      স্টুডেন্ট
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/instructor/courses/$id/assignments"
                      params={{ id: c.id }}
                    >
                      অ্যাসাইনমেন্ট
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
