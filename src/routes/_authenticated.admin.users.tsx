import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { listUsers, setUserRole } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: UsersAdmin,
});

const ROLES = ["student", "instructor", "moderator", "admin"] as const;

function UsersAdmin() {
  const fn = useServerFn(listUsers);
  const setRole = useServerFn(setUserRole);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "users"], queryFn: () => fn() });

  const mut = useMutation({
    mutationFn: (v: { user_id: string; role: typeof ROLES[number]; enabled: boolean }) => setRole({ data: v }),
    onSuccess: () => { toast.success("রোল আপডেট হয়েছে"); qc.invalidateQueries({ queryKey: ["admin", "users"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const users = data?.users ?? [];
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold">ইউজার ম্যানেজমেন্ট</h1>
        <p className="text-sm text-muted-foreground">ইউজার ও তাদের রোল ব্যবস্থাপনা করুন।</p>
      </div>
      <Card className="rounded-2xl"><CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>নাম</TableHead><TableHead>রোলস</TableHead>{ROLES.map((r) => <TableHead key={r} className="text-center">{r}</TableHead>)}<TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={3 + ROLES.length} className="py-8 text-center">লোড…</TableCell></TableRow> :
              users.map((u: any) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="font-medium">{u.display_name || "—"}</div>
                    <div className="text-xs text-muted-foreground font-mono">{u.user_id.slice(0, 8)}</div>
                  </TableCell>
                  <TableCell className="space-x-1">{u.roles.map((r: string) => <Badge key={r} variant="outline">{r}</Badge>)}</TableCell>
                  {ROLES.map((r) => (
                    <TableCell key={r} className="text-center">
                      <Switch
                        checked={u.roles.includes(r)}
                        onCheckedChange={(v) => mut.mutate({ user_id: u.user_id, role: r, enabled: v })}
                      />
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <Link to="/admin/users/$id" params={{ id: u.user_id }} className="text-xs underline">বিস্তারিত</Link>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent></Card>
    </div>
  );
}
