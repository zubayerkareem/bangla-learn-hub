import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

import { StaticPage } from "@/components/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

const submitContact = createServerFn({ method: "POST" })
  .inputValidator((raw) =>
    z.object({
      name: z.string().min(1).max(120),
      email: z.string().email(),
      message: z.string().min(5).max(5000),
    }).parse(raw),
  )
  .handler(async ({ data }) => {
    const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { error } = await client.from("support_tickets").insert({
      user_id: "00000000-0000-0000-0000-000000000000",
      subject: `Contact: ${data.name} <${data.email}>`,
      message: data.message,
      priority: "normal",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "যোগাযোগ · শিক্ষাপথ" }] }),
  component: ContactPage,
});

function ContactPage() {
  const fn = useServerFn(submitContact);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const mut = useMutation({
    mutationFn: () => fn({ data: form }),
    onSuccess: () => { toast.success("বার্তা পাঠানো হয়েছে"); setForm({ name: "", email: "", message: "" }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div>
      <StaticPage slug="contact" fallbackTitle="যোগাযোগ" fallbackBody="যেকোনো প্রশ্নে নিচের ফর্মে আমাদের জানান।" />
      <div className="mx-auto max-w-3xl px-4 pb-24 md:px-8">
        <Card className="rounded-2xl"><CardContent className="p-6">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
            <div><Label>নাম</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>ইমেইল</Label><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>বার্তা</Label><Textarea required rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
            <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "পাঠানো হচ্ছে…" : "পাঠান"}</Button>
          </form>
        </CardContent></Card>
      </div>
    </div>
  );
}
