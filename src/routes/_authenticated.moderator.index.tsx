import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/moderator/")({
  component: () => (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">মডারেটর ড্যাশবোর্ড</h1>
      <p className="text-sm text-muted-foreground">কন্টেন্ট পর্যালোচনা ও কমিউনিটি ব্যবস্থাপনা।</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        <li><Link to="/moderator/courses" className="block rounded-xl border border-border p-4 hover:border-foreground">কোর্স রিভিউ →</Link></li>
        <li><Link to="/moderator/comments" className="block rounded-xl border border-border p-4 hover:border-foreground">কমেন্ট মডারেশন →</Link></li>
        <li><Link to="/moderator/blog" className="block rounded-xl border border-border p-4 hover:border-foreground">ব্লগ ম্যানেজমেন্ট →</Link></li>
        <li><Link to="/moderator/support" className="block rounded-xl border border-border p-4 hover:border-foreground">সাপোর্ট টিকেট →</Link></li>
      </ul>
    </div>
  ),
});
