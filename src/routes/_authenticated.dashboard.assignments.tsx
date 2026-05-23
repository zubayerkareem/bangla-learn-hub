import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { listMyAssignments, submitAssignment } from "@/lib/assignments.functions";

export const Route = createFileRoute("/_authenticated/dashboard/assignments")({
  component: MyAssignmentsPage,
});

function MyAssignmentsPage() {
  const qc = useQueryClient();
  const list = useServerFn(listMyAssignments);
  const submit = useServerFn(submitAssignment);
  const { data, isLoading } = useQuery({
    queryKey: ["my-assignments"],
    queryFn: () => list(),
  });

  if (isLoading || !data) return <div className="py-10 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">আমার অ্যাসাইনমেন্ট</h1>
      {data.items.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">কোনো অ্যাসাইনমেন্ট নেই।</CardContent></Card>
      ) : (
        data.items.map((it) => (
          <SubmitCard
            key={it.id}
            item={it}
            onSubmit={async (content, file_url) => {
              try {
                await submit({ data: { assignment_id: it.id, content, file_url } });
                toast.success("জমা দেওয়া হয়েছে");
                qc.invalidateQueries({ queryKey: ["my-assignments"] });
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          />
        ))
      )}
    </div>
  );
}

function SubmitCard({
  item,
  onSubmit,
}: {
  item: Awaited<ReturnType<typeof listMyAssignments>>["items"][number];
  onSubmit: (content: string | null, file_url: string | null) => Promise<void>;
}) {
  const [content, setContent] = useState(item.submission ? "" : "");
  const [fileUrl, setFileUrl] = useState("");
  const m = useMutation({
    mutationFn: () => onSubmit(content || null, fileUrl || null),
  });

  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">{item.title}</h3>
              {item.course && (
                <Badge variant="outline" className="text-xs">{item.course.title}</Badge>
              )}
            </div>
            {item.due_at && (
              <p className="text-sm text-muted-foreground">
                ডেডলাইন: {new Date(item.due_at).toLocaleString("bn-BD")}
              </p>
            )}
            {item.description && <p className="mt-1 text-sm">{item.description}</p>}
          </div>
          {item.submission && (
            <Badge variant={item.submission.graded_at ? "default" : "secondary"}>
              {item.submission.graded_at
                ? `গ্রেড: ${item.submission.score}/${item.max_score}`
                : "জমা দেওয়া"}
            </Badge>
          )}
        </div>
        <Textarea
          rows={3}
          placeholder="আপনার উত্তর..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <Input
          placeholder="ফাইল URL (ঐচ্ছিক)"
          value={fileUrl}
          onChange={(e) => setFileUrl(e.target.value)}
        />
        <Button size="sm" disabled={(!content && !fileUrl) || m.isPending} onClick={() => m.mutate()}>
          {item.submission ? "পুনরায় জমা দিন" : "জমা দিন"}
        </Button>
      </CardContent>
    </Card>
  );
}
