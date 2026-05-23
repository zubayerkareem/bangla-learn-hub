import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminListRefunds, adminSetRefundStatus } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/refunds")({
  component: RefundsAdmin,
});

function RefundsAdmin() {
  const list = useServerFn(adminListRefunds);
  const update = useServerFn(adminSetRefundStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "refunds"],
    queryFn: () => list(),
  });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: "approved" | "rejected" }) =>
      update({ data: { id: v.id, status: v.status } }),
    onSuccess: () => { toast.success("আপডেট হয়েছে"); qc.invalidateQueries({ queryKey: ["admin", "refunds"] }); },
  });
  const rows = data?.rows ?? [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">রিফান্ড রিকোয়েস্ট</h1>
      </div>
      <Card className="rounded-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>তারিখ</TableHead><TableHead>পরিমাণ</TableHead><TableHead>কারণ</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead className="text-right">অ্যাকশন</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {isLoading ? <TableRow><TableCell colSpan={5} className="py-8 text-center">লোড…</TableCell></TableRow> :
                rows.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">কোনো রিকোয়েস্ট নেই।</TableCell></TableRow> :
                rows.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString("bn-BD")}</TableCell>
                    <TableCell>৳ {Math.round(Number(r.amount))}</TableCell>
                    <TableCell className="max-w-xs truncate">{r.reason}</TableCell>
                    <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                    <TableCell className="text-right space-x-2">
                      {r.status === "requested" && (
                        <>
                          <Button size="sm" onClick={() => setStatus.mutate({ id: r.id, status: "approved" })}>Approve</Button>
                          <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: r.id, status: "rejected" })}>Reject</Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
