import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Trash2, ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/lib/cart.store";
import { toBnNumber } from "@/lib/bn-number";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "কার্ট — শিক্ষাপথ" },
      { name: "description", content: "আপনার নির্বাচিত কোর্সসমূহ দেখুন এবং চেকআউট করুন।" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const total = useCart((s) => s.total());
  const navigate = useNavigate();

  const currencyLabel = items[0]?.currency === "BDT" ? "৳" : items[0]?.currency ?? "৳";

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-6 font-display text-3xl font-bold">কার্ট খালি</h1>
        <p className="mt-3 text-muted-foreground">
          এখনো কোনো কোর্স যোগ করেননি। কোর্স লিস্ট থেকে পছন্দের কোর্স বেছে নিন।
        </p>
        <Button asChild className="mt-6 rounded-xl">
          <Link to="/courses">কোর্স দেখুন</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-8">
      <h1 className="font-display text-3xl font-bold">আপনার কার্ট</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {toBnNumber(items.length)} টি কোর্স নির্বাচিত
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {items.map((it) => {
            const effective = Number(it.sale_price ?? it.price);
            const hasDiscount = it.sale_price != null && Number(it.sale_price) < Number(it.price);
            return (
              <Card key={it.courseId} className="overflow-hidden rounded-2xl border-border shadow-none">
                <div className="flex gap-4 p-4">
                  <Link
                    to="/courses/$slug"
                    params={{ slug: it.slug }}
                    className="block h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-muted"
                  >
                    {it.thumbnail_url ? (
                      <img src={it.thumbnail_url} alt={it.title} className="h-full w-full object-cover" />
                    ) : null}
                  </Link>
                  <div className="flex flex-1 flex-col justify-between gap-2">
                    <Link
                      to="/courses/$slug"
                      params={{ slug: it.slug }}
                      className="font-display font-semibold leading-snug hover:underline"
                    >
                      {it.title}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-bold">
                        {currencyLabel}
                        {toBnNumber(effective.toLocaleString("en-US"))}
                      </span>
                      {hasDiscount ? (
                        <span className="text-sm text-muted-foreground line-through">
                          {currencyLabel}
                          {toBnNumber(Number(it.price).toLocaleString("en-US"))}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(it.courseId)}
                    aria-label="Remove"
                    className="self-start"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="h-fit rounded-2xl border-border shadow-none">
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-lg font-semibold">সারসংক্ষেপ</h2>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">সাবটোটাল</span>
              <span>
                {currencyLabel}
                {toBnNumber(total.toLocaleString("en-US"))}
              </span>
            </div>
            <div className="border-t border-border pt-4 text-base font-semibold">
              <div className="flex items-center justify-between">
                <span>মোট</span>
                <span>
                  {currencyLabel}
                  {toBnNumber(total.toLocaleString("en-US"))}
                </span>
              </div>
            </div>
            <Button
              size="lg"
              className="w-full rounded-xl"
              onClick={() => navigate({ to: "/checkout" })}
            >
              চেকআউটে যান
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full rounded-xl">
              <Link to="/courses">আরও কোর্স দেখুন</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
