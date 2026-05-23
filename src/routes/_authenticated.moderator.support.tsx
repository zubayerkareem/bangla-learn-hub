import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { adminList } from "@/lib/admin-crud.functions";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/moderator/support")({
  component: ModSupport,
});

function ModSupport() {
  const fn = useServerFn(adminList);
  const { data, isLoading } = useQuery({
    queryKey: ["mod", "support"],
    queryFn: () => fn({ data: { table: "support_tickets", orderBy: "created_at", ascending: false } }),
  });
  const rows = data?.rows ?? [];
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold">সাপোর্ট টিকেট</h1>
      <Table>
        <TableHeader><TableRow><TableHead>বিষয়</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead>প্রায়োরিটি</TableHead><TableHead>তারিখ</TableHead></TableRow></TableHeader>
        <TableBody>
          {isLoading ? <TableRow><TableCell colSpan={4} className="py-6 text-center">লোড…</TableCell></TableRow> :
            rows.length === 0 ? <TableRow><TableCell colSpan={4} className="py-6 text-center text-muted-foreground">কিছু নেই।</TableCell></TableRow> :
            rows.map((t: any) => (
              <TableRow key={t.id}>
                <TableCell className="max-w-xs truncate font-medium">{t.subject}</TableCell>
                <TableCell><Badge>{t.status}</Badge></TableCell>
                <TableCell><Badge variant="outline">{t.priority}</Badge></TableCell>
                <TableCell className="text-xs">{new Date(t.created_at).toLocaleDateString("bn-BD")}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}
