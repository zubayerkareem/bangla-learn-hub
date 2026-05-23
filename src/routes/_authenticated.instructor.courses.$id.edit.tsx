import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  createLesson,
  createSection,
  deleteCourse,
  deleteLesson,
  deleteSection,
  getCourseForEdit,
  updateCourse,
  updateLesson,
  updateSection,
} from "@/lib/instructor.functions";

export const Route = createFileRoute("/_authenticated/instructor/courses/$id/edit")({
  component: EditCoursePage,
});

function EditCoursePage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const get = useServerFn(getCourseForEdit);
  const upd = useServerFn(updateCourse);
  const del = useServerFn(deleteCourse);

  const { data, isLoading } = useQuery({
    queryKey: ["instructor-course", id],
    queryFn: () => get({ data: { id } }),
  });

  if (isLoading || !data) return <div className="py-10 text-center">লোড হচ্ছে...</div>;
  return (
    <CourseEditor data={data} courseId={id} onChanged={() => qc.invalidateQueries({ queryKey: ["instructor-course", id] })} updateFn={upd} deleteFn={del} />
  );
}

type EditData = Awaited<ReturnType<typeof getCourseForEdit>>;

function CourseEditor({
  data,
  courseId,
  onChanged,
  updateFn,
  deleteFn,
}: {
  data: EditData;
  courseId: string;
  onChanged: () => void;
  updateFn: ReturnType<typeof useServerFn<typeof updateCourse>>;
  deleteFn: ReturnType<typeof useServerFn<typeof deleteCourse>>;
}) {
  const c = data.course;
  const [form, setForm] = useState({
    title: c.title,
    subtitle: c.subtitle ?? "",
    description: c.description ?? "",
    thumbnail_url: c.thumbnail_url ?? "",
    trailer_url: c.trailer_url ?? "",
    category_id: c.category_id ?? "",
    price: String(c.price ?? 0),
    sale_price: c.sale_price != null ? String(c.sale_price) : "",
    level: c.level,
    language: c.language,
    status: c.status,
  });
  useEffect(() => {
    setForm({
      title: c.title,
      subtitle: c.subtitle ?? "",
      description: c.description ?? "",
      thumbnail_url: c.thumbnail_url ?? "",
      trailer_url: c.trailer_url ?? "",
      category_id: c.category_id ?? "",
      price: String(c.price ?? 0),
      sale_price: c.sale_price != null ? String(c.sale_price) : "",
      level: c.level,
      language: c.language,
      status: c.status,
    });
  }, [c]);

  const save = useMutation({
    mutationFn: () =>
      updateFn({
        data: {
          id: courseId,
          title: form.title,
          subtitle: form.subtitle || null,
          description: form.description || null,
          thumbnail_url: form.thumbnail_url || null,
          trailer_url: form.trailer_url || null,
          category_id: form.category_id || null,
          price: Number(form.price) || 0,
          sale_price: form.sale_price ? Number(form.sale_price) : null,
          level: form.level,
          language: form.language,
          status: form.status,
        },
      }),
    onSuccess: () => {
      toast.success("সংরক্ষিত হয়েছে");
      onChanged();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: () => deleteFn({ data: { id: courseId } }),
    onSuccess: () => {
      toast.success("কোর্স ডিলিট হয়েছে");
      window.location.href = "/instructor/courses";
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">কোর্স সম্পাদনা</h1>
        <Badge variant={c.status === "published" ? "default" : "outline"}>{c.status}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>মূল তথ্য</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="শিরোনাম">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="সাবটাইটেল">
            <Textarea rows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          </Field>
          <Field label="বিবরণ">
            <Textarea rows={6} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="থাম্বনেইল URL">
              <Input value={form.thumbnail_url} onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })} />
            </Field>
            <Field label="ট্রেলার URL">
              <Input value={form.trailer_url} onChange={(e) => setForm({ ...form, trailer_url: e.target.value })} />
            </Field>
            <Field label="মূল্য">
              <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </Field>
            <Field label="সেল মূল্য">
              <Input type="number" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} />
            </Field>
            <Field label="লেভেল">
              <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v as typeof form.level })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">বিগিনার</SelectItem>
                  <SelectItem value="intermediate">ইন্টারমিডিয়েট</SelectItem>
                  <SelectItem value="advanced">অ্যাডভান্সড</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="ক্যাটেগরি">
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {data.categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="স্ট্যাটাস">
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as typeof form.status })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">ড্রাফট</SelectItem>
                  <SelectItem value="published">পাবলিশড</SelectItem>
                  <SelectItem value="archived">আর্কাইভড</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="flex justify-between">
            <Button variant="destructive" onClick={() => confirm("ডিলিট করবেন?") && remove.mutate()}>
              ডিলিট
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "সংরক্ষণ..." : "সংরক্ষণ করুন"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <CurriculumBuilder
        courseId={courseId}
        sections={data.sections}
        onChanged={onChanged}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function CurriculumBuilder({
  courseId,
  sections,
  onChanged,
}: {
  courseId: string;
  sections: EditData["sections"];
  onChanged: () => void;
}) {
  const addSec = useServerFn(createSection);
  const updSec = useServerFn(updateSection);
  const delSec = useServerFn(deleteSection);
  const addLes = useServerFn(createLesson);
  const delLes = useServerFn(deleteLesson);
  const [newSection, setNewSection] = useState("");

  return (
    <Card>
      <CardHeader>
        <CardTitle>কারিকুলাম</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="নতুন সেকশন শিরোনাম"
            value={newSection}
            onChange={(e) => setNewSection(e.target.value)}
          />
          <Button
            onClick={async () => {
              if (!newSection) return;
              try {
                await addSec({ data: { course_id: courseId, title: newSection } });
                setNewSection("");
                onChanged();
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            <Plus className="mr-1 h-4 w-4" /> সেকশন
          </Button>
        </div>

        {sections.map((s) => (
          <Card key={s.id} className="border-dashed">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-2">
                <Input
                  defaultValue={s.title}
                  onBlur={async (e) => {
                    if (e.target.value !== s.title) {
                      await updSec({ data: { id: s.id, title: e.target.value } });
                      onChanged();
                    }
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => {
                    if (!confirm("সেকশন ডিলিট?")) return;
                    await delSec({ data: { id: s.id } });
                    onChanged();
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <ul className="space-y-1">
                {s.lessons.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span>{l.title}</span>
                      {l.is_free_preview && (
                        <Badge variant="outline" className="text-xs">প্রিভিউ</Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={async () => {
                        if (!confirm("লেসন ডিলিট?")) return;
                        await delLes({ data: { id: l.id } });
                        onChanged();
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>

              <NewLessonForm
                courseId={courseId}
                sectionId={s.id}
                onCreate={async (p) => {
                  await addLes({ data: { course_id: courseId, section_id: s.id, ...p } });
                  onChanged();
                }}
              />
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}

function NewLessonForm({
  onCreate,
}: {
  courseId: string;
  sectionId: string;
  onCreate: (p: { title: string; video_url: string | null; duration_seconds: number; is_free_preview: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [video, setVideo] = useState("");
  const [duration, setDuration] = useState("0");
  const [preview, setPreview] = useState(false);

  return (
    <div className="rounded-lg border border-dashed p-3 space-y-2">
      <div className="grid gap-2 md:grid-cols-4">
        <Input
          placeholder="লেসনের শিরোনাম"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="md:col-span-2"
        />
        <Input
          placeholder="ভিডিও URL (YouTube)"
          value={video}
          onChange={(e) => setVideo(e.target.value)}
        />
        <Input
          type="number"
          placeholder="সেকেন্ড"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={preview} onCheckedChange={(v) => setPreview(!!v)} />
          ফ্রি প্রিভিউ
        </label>
        <Button
          size="sm"
          onClick={async () => {
            if (!title) return;
            try {
              await onCreate({
                title,
                video_url: video || null,
                duration_seconds: Number(duration) || 0,
                is_free_preview: preview,
              });
              setTitle("");
              setVideo("");
              setDuration("0");
              setPreview(false);
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          <Plus className="mr-1 h-4 w-4" /> লেসন যোগ
        </Button>
      </div>
    </div>
  );
}
