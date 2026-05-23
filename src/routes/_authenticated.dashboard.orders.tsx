import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyOrders } from "@/lib/checkout.functions";
import { toBnNumber } from "@/lib/bn-number";

const ordersQuery = queryOptions({
  queryKey: ["my-orders"],
  queryFn: () => listMyOrders(),
});

export const Route = createFileRoute("/_authenticated/dashboard/orders")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ordersQuery),
  head: () => ({ meta: [{ title: "অর্ডার — শিক্ষাপথ" }] }),
  component: OrdersPage,
});

const STATUS_LABEL: Record<string, string> = {
  pending: "পেন্ডিং",
  paid: "পরিশোধিত",
  failed: "ব্যর্থ",
  refunded: "রিফান্ডেড",
  cancelled: "বাতিল",
};

function OrdersPage() {
  const { data } = useSuspenseQuery(ordersQuery);
  const orders = data.orders;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">অর্ডার</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          আপনার সব অর্ডারের তালিকা
        </p>
      </div>

      {orders.length === 0 ? (
        <Card className="rounded-2xl border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-4 p-12 text-center">
            <Receipt className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">কোনো অর্ডার নেই।</p>
            <Button asChild className="rounded-xl">
              <Link to="/courses">কোর্স দেখুন</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const currency = o.currency === "BDT" ? "৳" : o.currency;
            const date = new Date(o.placed_at).toLocaleDateString("bn-BD");
            return (
              <Card key={o.id} className="rounded-2xl border-border shadow-none">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground">
                        #{o.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-muted-foreground">{date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant={o.status === "paid" ? "default" : "outline"}
                        className="rounded-full text-[10px] uppercase tracking-wider"
                      >
                        {STATUS_LABEL[o.status] ?? o.status}
                      </Badge>
                      <span className="font-display text-lg font-bold">
                        {currency}
                        {toBnNumber(Number(o.total).toLocaleString("en-US"))}
                      </span>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {o.items.map((it) => (
                      <li
                        key={`${o.id}-${it.course_id}`}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        {it.slug ? (
                          <Link
                            to="/courses/$slug"
                            params={{ slug: it.slug }}
                            className="line-clamp-1 hover:underline"
                          >
                            {it.title ?? "কোর্স"}
                          </Link>
                        ) : (
                          <span>{it.title ?? "কোর্স"}</span>
                        )}
                        <span className="text-muted-foreground">
                          {currency}
                          {toBnNumber(it.unit_price.toLocaleString("en-US"))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
