import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { listAllCourses, setCourseStatus } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/courses")({
  component: AdminCourses,
});

function AdminCourses() {
  const list = useServerFn(listAllCourses);
  const setStatus = useServerFn(setCourseStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "courses"], queryFn: () => list({ data: {} }) });
  const mut = useMutation({
    mutationFn: (v: { id: string; status: "draft" | "published" | "archived" }) => setStatus({ data: v }),
    onSuccess: () => { toast.success("আপডেট হয়েছে"); qc.invalidateQueries({ queryKey: ["admin", "courses"] }); },
  });
  const rows = data?.courses ?? [];
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold">সব কোর্স</h1></div>
      <Card className="rounded-2xl"><CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>শিরোনাম</TableHead><TableHead>মূল্য</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead>তৈরি</TableHead><TableHead className="text-right">অ্যাকশন</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={5} className="py-8 text-center">লোড…</TableCell></TableRow> :
              rows.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">কোনো কোর্স নেই।</TableCell></TableRow> :
              rows.map((c: any) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.title}</TableCell>
                  <TableCell>৳ {Math.round(Number(c.price))}</TableCell>
                  <TableCell><Badge variant={c.status === "published" ? "default" : "outline"}>{c.status}</Badge></TableCell>
                  <TableCell className="text-xs">{new Date(c.created_at).toLocaleDateString("bn-BD")}</TableCell>
                  <TableCell className="text-right space-x-1">
                    {c.status !== "published" && <Button size="sm" onClick={() => mut.mutate({ id: c.id, status: "published" })}>Publish</Button>}
                    {c.status === "published" && <Button size="sm" variant="ghost" onClick={() => mut.mutate({ id: c.id, status: "archived" })}>Archive</Button>}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent></Card>
    </div>
  );
}
