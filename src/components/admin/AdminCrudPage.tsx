import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { adminDelete, adminInsert, adminList, adminUpdate } from "@/lib/admin-crud.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type AdminField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "boolean" | "json" | "url" | "datetime";
  required?: boolean;
  placeholder?: string;
};

export type AdminColumn = {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
};

interface Props {
  title: string;
  description?: string;
  table: string;
  fields: AdminField[];
  columns: AdminColumn[];
  orderBy?: string;
  ascending?: boolean;
  defaults?: Record<string, any>;
}

function castValue(field: AdminField, v: any): any {
  if (v === "" || v === undefined || v === null) return null;
  switch (field.type) {
    case "number":
      return Number(v);
    case "boolean":
      return Boolean(v);
    case "json":
      try {
        return typeof v === "string" ? JSON.parse(v) : v;
      } catch {
        throw new Error(`Invalid JSON in ${field.label}`);
      }
    case "datetime":
      return new Date(v).toISOString();
    default:
      return v;
  }
}

function toInputValue(field: AdminField, v: any): any {
  if (v === null || v === undefined) return field.type === "boolean" ? false : "";
  if (field.type === "json") return typeof v === "string" ? v : JSON.stringify(v, null, 2);
  if (field.type === "datetime") {
    try {
      return new Date(v).toISOString().slice(0, 16);
    } catch {
      return "";
    }
  }
  return v;
}

export function AdminCrudPage({
  title,
  description,
  table,
  fields,
  columns,
  orderBy = "created_at",
  ascending = false,
  defaults = {},
}: Props) {
  const list = useServerFn(adminList);
  const insert = useServerFn(adminInsert);
  const update = useServerFn(adminUpdate);
  const del = useServerFn(adminDelete);
  const qc = useQueryClient();

  const qk = ["admin", table, orderBy, ascending];
  const { data, isLoading } = useQuery({
    queryKey: qk,
    queryFn: () => list({ data: { table, orderBy, ascending } }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", table] });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});

  const openCreate = () => {
    setEditing(null);
    setForm({ ...defaults });
    setOpen(true);
  };
  const openEdit = (row: any) => {
    setEditing(row);
    const f: Record<string, any> = {};
    fields.forEach((fld) => (f[fld.key] = toInputValue(fld, row[fld.key])));
    setForm(f);
    setOpen(true);
  };

  const saveM = useMutation({
    mutationFn: async () => {
      const values: Record<string, any> = {};
      fields.forEach((fld) => {
        values[fld.key] = castValue(fld, form[fld.key]);
      });
      if (editing) {
        await update({ data: { table, id: editing.id, values } });
      } else {
        await insert({ data: { table, values: { ...defaults, ...values } } });
      }
    },
    onSuccess: () => {
      toast.success("সংরক্ষিত হয়েছে");
      setOpen(false);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteM = useMutation({
    mutationFn: (id: string) => del({ data: { table, id } }),
    onSuccess: () => {
      toast.success("ডিলিট হয়েছে");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{title}</h1>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <Button onClick={openCreate} className="rounded-xl">
          <Plus className="mr-2 h-4 w-4" /> নতুন
        </Button>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => (
                  <TableHead key={c.key}>{c.label}</TableHead>
                ))}
                <TableHead className="w-24 text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} className="py-8 text-center text-sm text-muted-foreground">
                    লোড হচ্ছে…
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} className="py-8 text-center text-sm text-muted-foreground">
                    কিছু পাওয়া যায়নি।
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row: any) => (
                  <TableRow key={row.id}>
                    {columns.map((c) => (
                      <TableCell key={c.key} className="max-w-xs truncate align-top">
                        {c.render ? c.render(row) : String(row[c.key] ?? "")}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            if (confirm("ডিলিট করতে চান?")) deleteM.mutate(row.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "এডিট" : "নতুন তৈরি"}</DialogTitle>
          </DialogHeader>
          <form
            id="admin-crud-form"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveM.mutate();
            }}
          >
            {fields.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label>{f.label}{f.required ? " *" : ""}</Label>
                {f.type === "textarea" || f.type === "json" ? (
                  <Textarea
                    rows={f.type === "json" ? 8 : 4}
                    required={f.required}
                    value={form[f.key] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className={f.type === "json" ? "font-mono text-xs" : ""}
                  />
                ) : f.type === "boolean" ? (
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={!!form[f.key]}
                      onCheckedChange={(v) => setForm({ ...form, [f.key]: v })}
                    />
                    <span className="text-sm text-muted-foreground">
                      {form[f.key] ? "চালু" : "বন্ধ"}
                    </span>
                  </div>
                ) : (
                  <Input
                    type={f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : f.type === "url" ? "url" : "text"}
                    required={f.required}
                    value={form[f.key] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              বাতিল
            </Button>
            <Button form="admin-crud-form" type="submit" disabled={saveM.isPending}>
              {saveM.isPending ? "সংরক্ষণ…" : "সংরক্ষণ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
