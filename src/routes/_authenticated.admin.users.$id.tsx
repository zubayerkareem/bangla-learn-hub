import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { listUsers } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/users/$id")({
  component: UserDetail,
});

function UserDetail() {
  const { id } = Route.useParams();
  const fn = useServerFn(listUsers);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "users"], queryFn: () => fn() });
  const u = data?.users.find((x: any) => x.user_id === id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">ইউজার বিস্তারিত</h1>
        <Button asChild variant="outline" size="sm"><Link to="/admin/users">← ফিরে যান</Link></Button>
      </div>
      <Card className="rounded-2xl"><CardContent className="p-6 space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">লোড…</p> : !u ? (
          <p className="text-sm text-muted-foreground">ইউজার পাওয়া যায়নি।</p>
        ) : (
          <>
            <div><div className="text-xs uppercase text-muted-foreground">নাম</div><div className="font-medium">{u.display_name || "—"}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">User ID</div><div className="font-mono text-sm">{u.user_id}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">Locale</div><div>{u.locale}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">Bio</div><div className="text-sm">{u.bio || "—"}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">রোলস</div><div className="space-x-1 mt-1">{u.roles.length ? u.roles.map((r: string) => <Badge key={r} variant="outline">{r}</Badge>) : "—"}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">জয়েন</div><div className="text-sm">{new Date(u.created_at).toLocaleString("bn-BD")}</div></div>
          </>
        )}
      </CardContent></Card>
    </div>
  );
}
