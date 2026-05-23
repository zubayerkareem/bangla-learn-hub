import { useLocation } from "@tanstack/react-router";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { LanguageToggle } from "@/components/LanguageToggle";

import { adminNavGroups } from "./sidebar-data";

function findTitle(pathname: string): string {
  for (const group of adminNavGroups) {
    for (const item of group.items) {
      if (item.items) {
        for (const sub of item.items) {
          if (sub.url === pathname) return sub.title;
        }
        if (item.items.some((s) => pathname.startsWith(s.url))) return item.title;
      } else if (item.url === pathname || (item.url !== "/admin" && pathname.startsWith(item.url))) {
        return item.title;
      }
    }
  }
  return "ড্যাশবোর্ড";
}

export function AdminHeader() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const title = findTitle(pathname);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md">
      <SidebarTrigger variant="outline" className="max-md:scale-110" />
      <Separator orientation="vertical" className="h-6" />
      <h1 className="font-display text-base font-semibold tracking-tight">{title}</h1>
      <div className="ms-auto flex items-center gap-2">
        <LanguageToggle />
      </div>
    </header>
  );
}
