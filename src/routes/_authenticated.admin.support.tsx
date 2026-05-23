import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { adminList, adminUpdate, adminReplySupport } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/support")({
  component: SupportAdmin,
});

function SupportAdmin() {
  const list = useServerFn(adminList);
  const update = useServerFn(adminUpdate);
  const insertReply = useServerFn(adminReplySupport);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "support_tickets"],
    queryFn: () => list({ data: { table: "support_tickets", orderBy: "created_at", ascending: false } }),
  });
  const [active, setActive] = useState<any | null>(null);
  const [reply, setReply] = useState("");

  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: string }) =>
      update({ data: { table: "support_tickets", id: v.id, values: { status: v.status } } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "support_tickets"] }),
  });

  const sendReply = useMutation({
    mutationFn: async () => {
      if (!active) return;
      await insertReply({ data: { ticket_id: active.id, body: reply } });
    },
    onSuccess: () => { toast.success("জবাব পাঠানো হয়েছে"); setReply(""); setActive(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = data?.rows ?? [];
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold">সাপোর্ট টিকেট</h1></div>
      <Card className="rounded-2xl"><CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>বিষয়</TableHead><TableHead>প্রায়োরিটি</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead>তারিখ</TableHead><TableHead className="text-right">অ্যাকশন</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={5} className="py-8 text-center">লোড…</TableCell></TableRow> :
              rows.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">কোনো টিকেট নেই।</TableCell></TableRow> :
              rows.map((t: any) => (
                <TableRow key={t.id}>
                  <TableCell className="max-w-xs truncate font-medium">{t.subject}</TableCell>
                  <TableCell><Badge variant="outline">{t.priority}</Badge></TableCell>
                  <TableCell><Badge>{t.status}</Badge></TableCell>
                  <TableCell className="text-xs">{new Date(t.created_at).toLocaleDateString("bn-BD")}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" variant="outline" onClick={() => setActive(t)}>জবাব</Button>
                    {t.status !== "closed" && <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: t.id, status: "closed" })}>Close</Button>}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent></Card>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{active?.subject}</DialogTitle></DialogHeader>
          <div className="rounded-lg bg-muted p-3 text-sm">{active?.message}</div>
          <Textarea placeholder="আপনার জবাব…" value={reply} onChange={(e) => setReply(e.target.value)} rows={5} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setActive(null)}>বাতিল</Button>
            <Button onClick={() => sendReply.mutate()} disabled={!reply.trim()}>পাঠান</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
