import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { CourseCard } from "@/components/CourseCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listPublishedCourses } from "@/lib/courses.functions";

const coursesQuery = (categorySlug?: string) =>
  queryOptions({
    queryKey: ["courses", "list", categorySlug ?? "all"],
    queryFn: () => listPublishedCourses({ data: { categorySlug } }),
  });

type Search = { category?: string };

export const Route = createFileRoute("/courses/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    category: typeof s.category === "string" ? s.category : undefined,
  }),
  loaderDeps: ({ search }) => ({ category: search.category }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(coursesQuery(deps.category)),
  component: CoursesPage,
});

function CoursesPage() {
  const { category } = Route.useSearch();
  const { data } = useSuspenseQuery(coursesQuery(category));

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-20">
      <div className="mb-10 text-center">
        <Badge variant="outline" className="mb-4 rounded-full px-3 py-1 text-xs">
          কোর্স ক্যাটালগ
        </Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
          সব কোর্স একই জায়গায়
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          আপনার আগ্রহের বিষয় বেছে নিন এবং আজই শেখা শুরু করুন।
        </p>
      </div>

      <div className="mb-10 flex flex-wrap justify-center gap-2">
        <Button asChild variant={!category ? "default" : "outline"} size="sm" className="rounded-full">
          <Link to="/courses">সব</Link>
        </Button>
        {data.categories.map((c) => (
          <Button
            key={c.id}
            asChild
            variant={category === c.slug ? "default" : "outline"}
            size="sm"
            className="rounded-full"
          >
            <Link to="/courses" search={{ category: c.slug }}>
              {c.name}
            </Link>
          </Button>
        ))}
      </div>

      {data.courses.length === 0 ? (
        <p className="py-20 text-center text-muted-foreground">এই ক্যাটাগরিতে এখনো কোনো কোর্স নেই।</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.courses.map((c) => (
            <CourseCard key={c.id} {...c} />
          ))}
        </div>
      )}
    </div>
  );
}