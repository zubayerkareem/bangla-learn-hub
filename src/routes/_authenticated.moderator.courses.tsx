import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { listAllCourses, setCourseStatus } from "@/lib/admin-crud.functions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/moderator/courses")({
  component: ModCourses,
});

function ModCourses() {
  const list = useServerFn(listAllCourses);
  const setStatus = useServerFn(setCourseStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["mod", "courses"], queryFn: () => list({ data: { status: "draft" } }) });
  const mut = useMutation({
    mutationFn: (v: { id: string; status: "published" | "archived" }) => setStatus({ data: v }),
    onSuccess: () => { toast.success("আপডেট"); qc.invalidateQueries({ queryKey: ["mod", "courses"] }); },
  });
  const rows = data?.courses ?? [];
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold">কোর্স রিভিউ</h1>
      <Table>
        <TableHeader><TableRow><TableHead>শিরোনাম</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead className="text-right">অ্যাকশন</TableHead></TableRow></TableHeader>
        <TableBody>
          {isLoading ? <TableRow><TableCell colSpan={3} className="py-6 text-center">লোড…</TableCell></TableRow> :
            rows.length === 0 ? <TableRow><TableCell colSpan={3} className="py-6 text-center text-muted-foreground">কিছু নেই।</TableCell></TableRow> :
            rows.map((c: any) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.title}</TableCell>
                <TableCell><Badge variant="outline">{c.status}</Badge></TableCell>
                <TableCell className="text-right space-x-1">
                  <Button size="sm" onClick={() => mut.mutate({ id: c.id, status: "published" })}>Approve</Button>
                  <Button size="sm" variant="ghost" onClick={() => mut.mutate({ id: c.id, status: "archived" })}>Reject</Button>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}
