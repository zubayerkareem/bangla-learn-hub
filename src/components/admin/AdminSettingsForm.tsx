import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { getSetting, upsertSetting } from "@/lib/admin-crud.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export type SettingField = {
  key: string;
  label: string;
  type?: "text" | "url" | "password" | "number" | "boolean";
  placeholder?: string;
};

interface Props {
  title: string;
  description?: string;
  settingKey: string;
  isPublic?: boolean;
  fields: SettingField[];
}

export function AdminSettingsForm({ title, description, settingKey, isPublic, fields }: Props) {
  const get = useServerFn(getSetting);
  const save = useServerFn(upsertSetting);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "setting", settingKey],
    queryFn: () => get({ data: { key: settingKey } }),
  });
  const [form, setForm] = useState<Record<string, any>>({});
  useEffect(() => {
    if (data?.value) setForm(data.value);
    else setForm({});
  }, [data]);

  const mut = useMutation({
    mutationFn: () => save({ data: { key: settingKey, value: form, is_public: !!isPublic } }),
    onSuccess: () => toast.success("সংরক্ষিত হয়েছে"),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <Card className="rounded-2xl"><CardContent className="p-6">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
          {isLoading ? <p className="text-sm text-muted-foreground">লোড…</p> : fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label>{f.label}</Label>
              {f.type === "boolean" ? (
                <div className="flex items-center gap-2">
                  <Switch checked={!!form[f.key]} onCheckedChange={(v) => setForm({ ...form, [f.key]: v })} />
                  <span className="text-sm text-muted-foreground">{form[f.key] ? "চালু" : "বন্ধ"}</span>
                </div>
              ) : (
                <Input
                  type={f.type === "password" ? "password" : f.type === "number" ? "number" : f.type === "url" ? "url" : "text"}
                  placeholder={f.placeholder}
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })}
                />
              )}
            </div>
          ))}
          <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "সংরক্ষণ…" : "সংরক্ষণ"}</Button>
        </form>
      </CardContent></Card>
    </div>
  );
}
