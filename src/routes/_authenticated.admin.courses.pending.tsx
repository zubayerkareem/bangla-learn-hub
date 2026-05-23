import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { listAllCourses, setCourseStatus } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/courses/pending")({
  component: PendingCourses,
});

function PendingCourses() {
  const list = useServerFn(listAllCourses);
  const setStatus = useServerFn(setCourseStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "courses", "draft"], queryFn: () => list({ data: { status: "draft" } }) });
  const mut = useMutation({
    mutationFn: (v: { id: string; status: "published" | "archived" }) => setStatus({ data: v }),
    onSuccess: () => { toast.success("আপডেট হয়েছে"); qc.invalidateQueries({ queryKey: ["admin", "courses"] }); },
  });
  const rows = data?.courses ?? [];
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold">অনুমোদনের অপেক্ষায়</h1><p className="text-sm text-muted-foreground">ইন্সট্রাক্টরের জমা দেওয়া ড্রাফট কোর্স।</p></div>
      <Card className="rounded-2xl"><CardContent className="p-0">
        <Table>
          <TableHeader><TableRow><TableHead>শিরোনাম</TableHead><TableHead>মূল্য</TableHead><TableHead>তৈরি</TableHead><TableHead className="text-right">অ্যাকশন</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={4} className="py-8 text-center">লোড…</TableCell></TableRow> :
              rows.length === 0 ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">অপেক্ষমাণ কোর্স নেই।</TableCell></TableRow> :
              rows.map((c: any) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.title}</TableCell>
                  <TableCell>৳ {Math.round(Number(c.price))}</TableCell>
                  <TableCell className="text-xs">{new Date(c.created_at).toLocaleDateString("bn-BD")}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" onClick={() => mut.mutate({ id: c.id, status: "published" })}>Approve</Button>
                    <Button size="sm" variant="ghost" onClick={() => mut.mutate({ id: c.id, status: "archived" })}>Reject</Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent></Card>
    </div>
  );
}
