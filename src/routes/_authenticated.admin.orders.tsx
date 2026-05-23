import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminListOrders, adminSetOrderStatus } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  component: OrdersAdmin,
});

function OrdersAdmin() {
  const list = useServerFn(adminListOrders);
  const update = useServerFn(adminSetOrderStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: () => list(),
  });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: "paid" | "refunded" }) =>
      update({ data: { id: v.id, status: v.status } }),
    onSuccess: () => {
      toast.success("আপডেট হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
  const rows = data?.rows ?? [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">অর্ডার</h1>
        <p className="text-sm text-muted-foreground">সব অর্ডার ও পেমেন্ট স্ট্যাটাস।</p>
      </div>
      <Card className="rounded-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>তারিখ</TableHead>
                <TableHead>পরিমাণ</TableHead>
                <TableHead>স্ট্যাটাস</TableHead>
                <TableHead>প্রদানকারী</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">লোড…</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">কোনো অর্ডার নেই।</TableCell></TableRow>
              ) : rows.map((o: any) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-xs">#{o.id.slice(0, 8)}</TableCell>
                  <TableCell className="text-xs">{new Date(o.placed_at).toLocaleString("bn-BD")}</TableCell>
                  <TableCell>৳ {toBnNumber(Math.round(Number(o.total)))}</TableCell>
                  <TableCell>
                    <Badge variant={o.status === "paid" ? "default" : "outline"} className="rounded-full">{o.status}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{o.payment_provider ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {o.status !== "paid" && (
                      <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: o.id, status: "paid" })}>Mark paid</Button>
                    )}
                    {o.status === "paid" && (
                      <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: o.id, status: "refunded" })}>Refund</Button>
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
