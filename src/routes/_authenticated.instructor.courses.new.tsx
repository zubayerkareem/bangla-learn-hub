import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { listPublishedCourses } from "@/lib/courses.functions";
import { createCourse } from "@/lib/instructor.functions";

export const Route = createFileRoute("/_authenticated/instructor/courses/new")({
  component: NewCoursePage,
});

function NewCoursePage() {
  const navigate = useNavigate();
  const create = useServerFn(createCourse);
  const list = useServerFn(listPublishedCourses);
  const { data: meta } = useQuery({
    queryKey: ["categories-public"],
    queryFn: () => list({ data: { limit: 1 } }),
  });

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [price, setPrice] = useState("0");
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [categoryId, setCategoryId] = useState<string>("");

  const m = useMutation({
    mutationFn: () =>
      create({
        data: {
          title,
          subtitle: subtitle || null,
          price: Number(price) || 0,
          level,
          category_id: categoryId || null,
        },
      }),
    onSuccess: (res) => {
      toast.success("কোর্স তৈরি হয়েছে");
      navigate({ to: "/instructor/courses/$id/edit", params: { id: res.id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-bold">নতুন কোর্স</h1>
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="space-y-2">
            <Label>শিরোনাম</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>সাবটাইটেল</Label>
            <Textarea
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              rows={2}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>মূল্য (৳)</Label>
              <Input
                type="number"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>লেভেল</Label>
              <Select value={level} onValueChange={(v) => setLevel(v as typeof level)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">বিগিনার</SelectItem>
                  <SelectItem value="intermediate">ইন্টারমিডিয়েট</SelectItem>
                  <SelectItem value="advanced">অ্যাডভান্সড</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>ক্যাটেগরি</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {(meta?.categories ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => m.mutate()}
            disabled={!title || title.length < 3 || m.isPending}
            className="w-full"
          >
            {m.isPending ? "তৈরি হচ্ছে..." : "তৈরি করুন"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
