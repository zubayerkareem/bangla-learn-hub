import { Link, Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { Card, CardContent } from "@/components/ui/card";
import { getMyInstructorContext } from "@/lib/instructor.functions";

const links = [
  { to: "/moderator", label: "ড্যাশবোর্ড" },
  { to: "/moderator/courses", label: "কোর্স রিভিউ" },
  { to: "/moderator/blog", label: "ব্লগ" },
  { to: "/moderator/comments", label: "কমেন্ট" },
  { to: "/moderator/discussions", label: "আলোচনা" },
  { to: "/moderator/support", label: "সাপোর্ট" },
  { to: "/moderator/analytics", label: "অ্যানালিটিক্স" },
] as const;

export const Route = createFileRoute("/_authenticated/moderator")({
  beforeLoad: async () => {
    try {
      const ctx = await getMyInstructorContext();
      if (!ctx.isAdmin && !ctx.isModerator) {
        throw redirect({ to: "/dashboard" });
      }
    } catch (err) {
      if (err && typeof err === "object" && "to" in (err as any)) throw err;
      throw redirect({ to: "/dashboard" });
    }
  },
  component: ModeratorLayout,
});

function ModeratorLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="space-y-1">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="block rounded-xl border border-transparent px-3 py-2 text-sm hover:border-border [&.active]:bg-foreground [&.active]:text-background" activeOptions={{ exact: l.to === "/moderator" }}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Card className="rounded-2xl"><CardContent className="p-6"><Outlet /></CardContent></Card>
      </div>
    </div>
  );
}
