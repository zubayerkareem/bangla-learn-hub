import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createAssignment,
  deleteAssignment,
  gradeSubmission,
  listCourseAssignments,
  listSubmissions,
} from "@/lib/assignments.functions";

export const Route = createFileRoute("/_authenticated/instructor/courses/$id/assignments")({
  component: AssignmentsPage,
});

function AssignmentsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const list = useServerFn(listCourseAssignments);
  const create = useServerFn(createAssignment);
  const del = useServerFn(deleteAssignment);

  const { data, isLoading } = useQuery({
    queryKey: ["instructor-assignments", id],
    queryFn: () => list({ data: { course_id: id } }),
  });

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [due, setDue] = useState("");
  const [max, setMax] = useState("100");
  const [open, setOpen] = useState<string | null>(null);

  const addM = useMutation({
    mutationFn: () =>
      create({
        data: {
          course_id: id,
          title,
          description: desc || null,
          due_at: due ? new Date(due).toISOString() : null,
          max_score: Number(max) || 100,
        },
      }),
    onSuccess: () => {
      toast.success("যোগ হয়েছে");
      setTitle(""); setDesc(""); setDue(""); setMax("100");
      qc.invalidateQueries({ queryKey: ["instructor-assignments", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delM = useMutation({
    mutationFn: (aid: string) => del({ data: { id: aid } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["instructor-assignments", id] }),
  });

  if (isLoading || !data) return <div className="py-10 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">অ্যাসাইনমেন্ট</h1>

      <Card>
        <CardHeader><CardTitle>নতুন অ্যাসাইনমেন্ট</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2"><Label>শিরোনাম</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="space-y-2"><Label>বিবরণ</Label><Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2"><Label>ডেডলাইন</Label><Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></div>
            <div className="space-y-2"><Label>সর্বোচ্চ স্কোর</Label><Input type="number" value={max} onChange={(e) => setMax(e.target.value)} /></div>
          </div>
          <Button disabled={!title || addM.isPending} onClick={() => addM.mutate()}>
            <Plus className="mr-1 h-4 w-4" /> যোগ করুন
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {data.assignments.map((a) => (
          <Card key={a.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{a.title}</h3>
                    <Badge variant="outline">{a.submissions} সাবমিশন</Badge>
                  </div>
                  {a.due_at && (
                    <p className="text-sm text-muted-foreground">
                      ডেডলাইন: {new Date(a.due_at).toLocaleString("bn-BD")}
                    </p>
                  )}
                  {a.description && <p className="mt-1 text-sm">{a.description}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => setOpen(open === a.id ? null : a.id)}>
                    সাবমিশন দেখুন
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => confirm("ডিলিট?") && delM.mutate(a.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {open === a.id && <SubmissionsPanel assignmentId={a.id} maxScore={a.max_score} />}
            </CardContent>
          </Card>
        ))}
        {data.assignments.length === 0 && (
          <p className="text-center text-muted-foreground py-6">কোনো অ্যাসাইনমেন্ট নেই।</p>
        )}
      </div>
    </div>
  );
}

function SubmissionsPanel({ assignmentId, maxScore }: { assignmentId: string; maxScore: number }) {
  const qc = useQueryClient();
  const list = useServerFn(listSubmissions);
  const grade = useServerFn(gradeSubmission);
  const { data, isLoading } = useQuery({
    queryKey: ["submissions", assignmentId],
    queryFn: () => list({ data: { assignment_id: assignmentId } }),
  });

  if (isLoading || !data) return <div className="py-4 text-sm text-muted-foreground">লোড হচ্ছে...</div>;
  if (data.submissions.length === 0) return <p className="text-sm text-muted-foreground py-3">কোনো সাবমিশন নেই।</p>;

  return (
    <div className="space-y-2 border-t pt-3">
      {data.submissions.map((s) => (
        <SubmissionRow
          key={s.id}
          sub={s}
          maxScore={maxScore}
          onGrade={async (score, feedback) => {
            try {
              await grade({ data: { id: s.id, score, feedback } });
              toast.success("গ্রেড দেওয়া হয়েছে");
              qc.invalidateQueries({ queryKey: ["submissions", assignmentId] });
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        />
      ))}
    </div>
  );
}

function SubmissionRow({
  sub,
  maxScore,
  onGrade,
}: {
  sub: { id: string; content: string | null; file_url: string | null; score: number | null; feedback: string | null; profile: { display_name: string | null } | null };
  maxScore: number;
  onGrade: (score: number, feedback: string | null) => Promise<void>;
}) {
  const [score, setScore] = useState(sub.score?.toString() ?? "");
  const [feedback, setFeedback] = useState(sub.feedback ?? "");
  return (
    <div className="rounded-lg border p-3 text-sm space-y-2">
      <div className="font-medium">{sub.profile?.display_name ?? "স্টুডেন্ট"}</div>
      {sub.content && <p className="whitespace-pre-wrap text-muted-foreground">{sub.content}</p>}
      {sub.file_url && <a href={sub.file_url} target="_blank" rel="noreferrer" className="text-primary underline">ফাইল দেখুন</a>}
      <div className="flex flex-wrap gap-2">
        <Input
          type="number"
          placeholder={`স্কোর /${maxScore}`}
          value={score}
          onChange={(e) => setScore(e.target.value)}
          className="w-32"
        />
        <Input
          placeholder="ফিডব্যাক"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="flex-1 min-w-[200px]"
        />
        <Button size="sm" onClick={() => onGrade(Number(score) || 0, feedback || null)}>
          গ্রেড দিন
        </Button>
      </div>
    </div>
  );
}
