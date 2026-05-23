import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { BookOpen, Radio } from "lucide-react";

import { getMyInstructorContext } from "@/lib/instructor.functions";
import { cn } from "@/lib/utils";

const ctxQuery = queryOptions({
  queryKey: ["instructor-ctx"],
  queryFn: () => getMyInstructorContext(),
});

export const Route = createFileRoute("/_authenticated/instructor")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ctxQuery),
  component: InstructorLayout,
});

const NAV = [
  { to: "/instructor/courses", label: "আমার কোর্স", icon: BookOpen },
  { to: "/instructor/live-classes", label: "লাইভ ক্লাস", icon: Radio },
] as const;

function InstructorLayout() {
  const { data } = useSuspenseQuery(ctxQuery);
  if (!data.isInstructor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">অনুমতি নেই</h1>
        <p className="mt-3 text-muted-foreground">
          এই পেজে প্রবেশের জন্য আপনার ইনস্ট্রাক্টর রোল প্রয়োজন।
        </p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav className="flex flex-row gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                )}
                activeProps={{
                  className:
                    "bg-foreground text-background hover:bg-foreground hover:text-background",
                }}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
