import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Pin, PinOff, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createDiscussion,
  getDiscussion,
  listDiscussions,
  replyToDiscussion,
  togglePinDiscussion,
} from "@/lib/discussions.functions";
import { getMyInstructorContext } from "@/lib/instructor.functions";

export const Route = createFileRoute("/_authenticated/instructor/courses/$id/discussions")({
  component: InstructorDiscussionsPage,
});

function InstructorDiscussionsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const fetchList = useServerFn(listDiscussions);
  const fetchCtx = useServerFn(getMyInstructorContext);
  const create = useServerFn(createDiscussion);
  const togglePin = useServerFn(togglePinDiscussion);

  const { data: ctx } = useQuery({ queryKey: ["instructor-ctx"], queryFn: () => fetchCtx() });
  const { data, isLoading } = useQuery({
    queryKey: ["discussions", id],
    queryFn: () => fetchList({ data: { courseId: id } }),
  });

  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const createMut = useMutation({
    mutationFn: () => create({ data: { courseId: id, title, body } }),
    onSuccess: () => {
      toast.success("পোস্ট করা হয়েছে");
      setTitle("");
      setBody("");
      qc.invalidateQueries({ queryKey: ["discussions", id] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const pinMut = useMutation({
    mutationFn: (vars: { id: string; pinned: boolean }) =>
      togglePin({ data: { id: vars.id, pinned: vars.pinned } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["discussions", id] }),
  });

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">আলোচনা ব্যবস্থাপনা</h1>
        <p className="text-sm text-muted-foreground">শিক্ষার্থীদের প্রশ্নের উত্তর দিন ও গুরুত্বপূর্ণ আলোচনা পিন করুন।</p>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="space-y-3 p-5">
          <h3 className="font-medium">নতুন ঘোষণা / প্রশ্ন</h3>
          <Input placeholder="শিরোনাম" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea placeholder="বিস্তারিত…" value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
          <Button
            onClick={() => createMut.mutate()}
            disabled={!title.trim() || !body.trim() || createMut.isPending}
          >
            পোস্ট করুন
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-muted-foreground">লোড হচ্ছে…</p>
      ) : !data?.discussions.length ? (
        <p className="text-muted-foreground">এখনো কোনো আলোচনা নেই।</p>
      ) : (
        <div className="space-y-3">
          {data.discussions.map((d) => (
            <Card key={d.id} className="rounded-2xl">
              <CardContent className="space-y-2 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {d.is_pinned ? <Pin className="h-3 w-3" /> : null}
                      <span>{d.author?.display_name ?? "Anonymous"}</span>
                      <span>·</span>
                      <span>{new Date(d.created_at).toLocaleDateString("bn-BD")}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" /> {d.reply_count}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold">{d.title}</h3>
                    <p className="text-sm text-muted-foreground">{d.body}</p>
                  </div>
                  {ctx?.isInstructor || ctx?.isAdmin ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => pinMut.mutate({ id: d.id, pinned: !d.is_pinned })}
                    >
                      {d.is_pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    </Button>
                  ) : null}
                </div>
                <Button variant="ghost" size="sm" onClick={() => setOpenId(openId === d.id ? null : d.id)}>
                  উত্তর দিন
                </Button>
                {openId === d.id ? <ReplyBox discussionId={d.id} /> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ReplyBox({ discussionId }: { discussionId: string }) {
  const qc = useQueryClient();
  const fetchOne = useServerFn(getDiscussion);
  const reply = useServerFn(replyToDiscussion);
  const [body, setBody] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["discussion", discussionId],
    queryFn: () => fetchOne({ data: { id: discussionId } }),
  });

  const mut = useMutation({
    mutationFn: () => reply({ data: { discussionId, body } }),
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["discussion", discussionId] });
      qc.invalidateQueries({ queryKey: ["discussions"] });
    },
  });

  if (isLoading) return <p className="text-xs text-muted-foreground">লোড হচ্ছে…</p>;

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      {data?.replies.map((r) => (
        <div key={r.id} className="border-l-2 border-border pl-3">
          <p className="text-xs text-muted-foreground">
            {r.author?.display_name ?? "Anonymous"} · {new Date(r.created_at).toLocaleString("bn-BD")}
          </p>
          <p className="text-sm">{r.body}</p>
        </div>
      ))}
      <div className="flex gap-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="আপনার উত্তর লিখুন…"
          rows={2}
          className="flex-1"
        />
        <Button onClick={() => mut.mutate()} disabled={!body.trim() || mut.isPending}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
