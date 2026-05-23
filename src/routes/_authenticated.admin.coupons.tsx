import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "@/lib/coupons.functions";

export const Route = createFileRoute("/_authenticated/admin/coupons")({
  component: CouponsAdminPage,
});

function CouponsAdminPage() {
  const list = useServerFn(listCoupons);
  const create = useServerFn(createCoupon);
  const update = useServerFn(updateCoupon);
  const remove = useServerFn(deleteCoupon);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "coupons"],
    queryFn: () => list(),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] });

  const createM = useMutation({
    mutationFn: (input: {
      code: string;
      discount_type: "percent" | "fixed";
      discount_value: number;
      max_uses: number | null;
      expires_at: string | null;
      is_active: boolean;
    }) => create({ data: input }),

    onSuccess: () => {
      toast.success("কুপন তৈরি হয়েছে");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleM = useMutation({
    mutationFn: (v: { id: string; is_active: boolean }) => update({ data: v }),
    onSuccess: invalidate,
  });

  const deleteM = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("ডিলিট হয়েছে");
      invalidate();
    },
  });

  const [form, setForm] = useState({
    code: "",
    discount_type: "percent" as "percent" | "fixed",
    discount_value: "10",
    max_uses: "",
    expires_at: "",
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createM.mutate({
      code: form.code,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      is_active: true,
    });
    setForm({ ...form, code: "", max_uses: "", expires_at: "" });
  };

  const coupons = data?.coupons ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">কুপন ব্যবস্থাপনা</h1>
        <p className="text-sm text-muted-foreground">ডিসকাউন্ট কোড তৈরি ও পরিচালনা করুন।</p>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-6">
            <div className="md:col-span-2">
              <Label>কোড</Label>
              <Input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="SAVE10"
                className="rounded-xl"
              />
            </div>
            <div>
              <Label>ধরন</Label>
              <Select
                value={form.discount_type}
                onValueChange={(v) =>
                  setForm({ ...form, discount_type: v as "percent" | "fixed" })
                }
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">শতাংশ (%)</SelectItem>
                  <SelectItem value="fixed">নির্দিষ্ট (৳)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>মান</Label>
              <Input
                required
                type="number"
                min="0"
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label>সর্বোচ্চ ব্যবহার</Label>
              <Input
                type="number"
                min="1"
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                placeholder="∞"
                className="rounded-xl"
              />
            </div>
            <div>
              <Label>মেয়াদ</Label>
              <Input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div className="md:col-span-6">
              <Button type="submit" disabled={createM.isPending} className="rounded-xl">
                <Plus className="mr-1 h-4 w-4" /> কুপন তৈরি করুন
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>কোড</TableHead>
                <TableHead>ছাড়</TableHead>
                <TableHead>ব্যবহার</TableHead>
                <TableHead>মেয়াদ</TableHead>
                <TableHead>সক্রিয়</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    লোড হচ্ছে...
                  </TableCell>
                </TableRow>
              ) : coupons.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    কোনো কুপন নেই।
                  </TableCell>
                </TableRow>
              ) : (
                coupons.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-semibold">{c.code}</TableCell>
                    <TableCell>
                      {c.discount_type === "percent"
                        ? `${c.discount_value}%`
                        : `৳${c.discount_value}`}
                    </TableCell>
                    <TableCell>
                      {c.used_count}
                      {c.max_uses != null ? ` / ${c.max_uses}` : ""}
                    </TableCell>
                    <TableCell>
                      {c.expires_at
                        ? new Date(c.expires_at).toLocaleDateString("bn-BD")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={c.is_active}
                        onCheckedChange={(v) =>
                          toggleM.mutate({ id: c.id, is_active: v })
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (confirm("কুপন ডিলিট করবেন?")) deleteM.mutate(c.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
