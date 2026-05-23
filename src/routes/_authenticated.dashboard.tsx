import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Radio,
  Receipt,
  UserCircle,
} from "lucide-react";

import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardLayout,
});

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean }[] = [
  { to: "/dashboard", label: "ওভারভিউ", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/courses", label: "আমার কোর্স", icon: BookOpen },
  { to: "/dashboard/assignments", label: "অ্যাসাইনমেন্ট", icon: ClipboardList },
  { to: "/dashboard/live-classes", label: "লাইভ ক্লাস", icon: Radio },
  { to: "/dashboard/discussions", label: "আলোচনা", icon: MessageSquare },
  { to: "/dashboard/certificates", label: "সার্টিফিকেট", icon: GraduationCap },
  { to: "/dashboard/orders", label: "অর্ডার", icon: Receipt },
  { to: "/dashboard/profile", label: "প্রোফাইল", icon: UserCircle },
];

function DashboardLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav className="flex flex-row gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to as "/dashboard"}
                activeOptions={{ exact: item.exact ?? false }}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                )}
                activeProps={{
                  className: "bg-foreground text-background hover:bg-foreground hover:text-background",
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
