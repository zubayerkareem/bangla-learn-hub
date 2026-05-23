import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { listMyCourses } from "@/lib/instructor.functions";
import {
  deleteLiveClass,
  listInstructorClasses,
  scheduleLiveClass,
  updateLiveClassStatus,
} from "@/lib/live-classes.functions";

export const Route = createFileRoute("/_authenticated/instructor/live-classes")({
  component: InstructorLivePage,
});

function InstructorLivePage() {
  const qc = useQueryClient();
  const fetchList = useServerFn(listInstructorClasses);
  const fetchCourses = useServerFn(listMyCourses);
  const schedule = useServerFn(scheduleLiveClass);
  const setStatus = useServerFn(updateLiveClassStatus);
  const del = useServerFn(deleteLiveClass);

  const { data: list, isLoading } = useQuery({
    queryKey: ["instructor-live"],
    queryFn: () => fetchList(),
  });
  const { data: coursesData } = useQuery({
    queryKey: ["my-courses"],
    queryFn: () => fetchCourses(),
  });

  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [duration, setDuration] = useState(60);
  const [meetingUrl, setMeetingUrl] = useState("");

  const schedMut = useMutation({
    mutationFn: () =>
      schedule({
        data: {
          courseId,
          title,
          description: description || null,
          scheduledAt: new Date(scheduledAt).toISOString(),
          durationMinutes: duration,
          meetingUrl: meetingUrl || null,
        },
      }),
    onSuccess: () => {
      toast.success("লাইভ ক্লাস সিডিউল করা হয়েছে");
      setTitle("");
      setDescription("");
      setScheduledAt("");
      setMeetingUrl("");
      qc.invalidateQueries({ queryKey: ["instructor-live"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const statusMut = useMutation({
    mutationFn: (vars: { id: string; status: "scheduled" | "live" | "ended" | "cancelled" }) =>
      setStatus({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["instructor-live"] }),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["instructor-live"] });
    },
  });

  const courseMap = new Map((list?.courses ?? []).map((c) => [c.id, c]));

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">লাইভ ক্লাস সিডিউল</h1>
        <p className="text-sm text-muted-foreground">নথিভুক্ত শিক্ষার্থীদের জন্য লাইভ সেশন তৈরি ও পরিচালনা করুন।</p>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="grid gap-4 p-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label>কোর্স</Label>
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger><SelectValue placeholder="কোর্স বাছাই" /></SelectTrigger>
              <SelectContent>
                {(coursesData?.courses ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>শিরোনাম</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>বিবরণ</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div className="space-y-2">
            <Label>সময়</Label>
            <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>স্থায়িত্ব (মিনিট)</Label>
            <Input
              type="number"
              min={5}
              max={600}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value) || 60)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>মিটিং লিংক</Label>
            <Input
              type="url"
              placeholder="https://meet.google.com/…"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Button
              onClick={() => schedMut.mutate()}
              disabled={!courseId || !title || !scheduledAt || schedMut.isPending}
            >
              সিডিউল করুন
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold">সিডিউলকৃত ক্লাসসমূহ</h2>
        {isLoading ? (
          <p className="text-muted-foreground">লোড হচ্ছে…</p>
        ) : !list?.classes.length ? (
          <p className="text-muted-foreground">এখনো কোনো ক্লাস সিডিউল করা হয়নি।</p>
        ) : (
          list.classes.map((c) => {
            const course = courseMap.get(c.course_id);
            return (
              <Card key={c.id} className="rounded-2xl">
                <CardContent className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">{course?.title}</p>
                    <h3 className="font-display text-lg font-semibold">{c.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {new Date(c.scheduled_at).toLocaleString("bn-BD")} · {c.duration_minutes} মিনিট
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={c.status}
                      onValueChange={(v) =>
                        statusMut.mutate({ id: c.id, status: v as "scheduled" | "live" | "ended" | "cancelled" })
                      }
                    >
                      <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="live">Live</SelectItem>
                        <SelectItem value="ended">Ended</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" onClick={() => delMut.mutate(c.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
