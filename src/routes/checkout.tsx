import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, Tag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart.store";
import { checkoutCart } from "@/lib/checkout.functions";
import { validateCoupon } from "@/lib/coupons.functions";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "চেকআউট — শিক্ষাপথ" },
      { name: "description", content: "আপনার অর্ডার সম্পন্ন করুন।" },
    ],
  }),
  component: CheckoutPage,
});

type Provider = "bkash" | "sslcommerz" | "manual";

function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const items = useCart((s) => s.items);
  const subtotal = useCart((s) => s.total());
  const clear = useCart((s) => s.clear);
  const navigate = useNavigate();
  const checkout = useServerFn(checkoutCart);
  const validate = useServerFn(validateCoupon);
  const [submitting, setSubmitting] = useState(false);
  const [provider, setProvider] = useState<Provider>("bkash");
  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/auth/login", search: { redirect: "/checkout" } });
    }
  }, [authLoading, user, navigate]);

  const currencyLabel = items[0]?.currency === "BDT" ? "৳" : items[0]?.currency ?? "৳";
  const total = Math.max(0, subtotal - (applied?.discount ?? 0));

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">কার্ট খালি</h1>
        <p className="mt-3 text-muted-foreground">চেকআউট করতে অন্তত একটি কোর্স যোগ করুন।</p>
        <Button asChild className="mt-6 rounded-xl">
          <Link to="/courses">কোর্স দেখুন</Link>
        </Button>
      </div>
    );
  }

  const handleApply = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setApplying(true);
    try {
      const res = await validate({ data: { code, subtotal } });
      setApplied({ code: res.code, discount: res.discount_amount });
      toast.success(`কুপন প্রয়োগ হয়েছে: ${currencyLabel}${toBnNumber(res.discount_amount.toLocaleString("en-US"))} ছাড়`);
    } catch (err) {
      setApplied(null);
      toast.error(err instanceof Error ? err.message : "কুপন অবৈধ");
    } finally {
      setApplying(false);
    }
  };

  const handlePay = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const res = await checkout({
        data: {
          course_ids: items.map((i) => i.courseId),
          coupon_code: applied?.code ?? null,
          payment_provider: provider,
        },
      });
      clear();
      if (res.already_enrolled) {
        toast.info("আপনি ইতিমধ্যেই এই কোর্সগুলোতে এনরোল করা।");
      } else {
        toast.success("পেমেন্ট সম্পন্ন — কোর্সে এনরোল হয়েছেন!");
      }
      navigate({ to: "/dashboard/courses" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "চেকআউট ব্যর্থ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-8">
      <h1 className="font-display text-3xl font-bold">চেকআউট</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        সিকিউর পেমেন্ট — পরবর্তী ধাপে আপনি কোর্সে এনরোল হয়ে যাবেন।
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card className="rounded-2xl border-border shadow-none">
            <CardContent className="space-y-4 p-6">
              <h2 className="font-display text-lg font-semibold">পেমেন্ট মেথড</h2>
              <RadioGroup
                value={provider}
                onValueChange={(v) => setProvider(v as Provider)}
                className="space-y-2"
              >
                {[
                  { v: "bkash", label: "বিকাশ (সফল্যান্ডবক্স)" },
                  { v: "sslcommerz", label: "SSLCommerz (স্যান্ডবক্স)" },
                  { v: "manual", label: "ম্যানুয়াল / অন্যান্য" },
                ].map((p) => (
                  <label
                    key={p.v}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm hover:bg-muted/40"
                  >
                    <RadioGroupItem value={p.v} id={`prov-${p.v}`} />
                    <span>{p.label}</span>
                  </label>
                ))}
              </RadioGroup>
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" /> স্যান্ডবক্স মোড — অর্ডার তৈরি হবে এবং সরাসরি এনরোল হবে।
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border shadow-none">
            <CardContent className="space-y-3 p-6">
              <h2 className="font-display text-lg font-semibold">অর্ডার আইটেম</h2>
              <ul className="divide-y divide-border">
                {items.map((it) => (
                  <li key={it.courseId} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="line-clamp-1">{it.title}</span>
                    <span className="font-medium">
                      {currencyLabel}
                      {toBnNumber(Number(it.sale_price ?? it.price).toLocaleString("en-US"))}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit rounded-2xl border-border shadow-none">
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-lg font-semibold">সারসংক্ষেপ</h2>

            <div className="space-y-2">
              <Label htmlFor="coupon" className="flex items-center gap-2 text-sm">
                <Tag className="h-3.5 w-3.5" /> কুপন কোড
              </Label>
              <div className="flex gap-2">
                <Input
                  id="coupon"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="SAVE10"
                  className="rounded-xl"
                  disabled={!!applied}
                />
                {applied ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      setApplied(null);
                      setCouponInput("");
                    }}
                  >
                    বাতিল
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={handleApply}
                    disabled={applying || !couponInput.trim()}
                  >
                    {applying ? "..." : "প্রয়োগ"}
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">সাবটোটাল</span>
                <span>
                  {currencyLabel}
                  {toBnNumber(subtotal.toLocaleString("en-US"))}
                </span>
              </div>
              {applied ? (
                <div className="flex items-center justify-between text-primary">
                  <span>ছাড় ({applied.code})</span>
                  <span>
                    -{currencyLabel}
                    {toBnNumber(applied.discount.toLocaleString("en-US"))}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-border pt-3 text-base font-semibold">
                <span>মোট দেয়</span>
                <span>
                  {currencyLabel}
                  {toBnNumber(total.toLocaleString("en-US"))}
                </span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full rounded-xl"
              onClick={handlePay}
              disabled={submitting || authLoading || !user}
            >
              {submitting ? "প্রসেসিং..." : "পেমেন্ট সম্পন্ন করুন"}
            </Button>
            <p className="flex items-center justify-center gap-2 pt-1 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" /> ৩০ দিনের রিফান্ড গ্যারান্টি
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
