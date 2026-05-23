import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PROVIDERS = ["bkash", "sslcommerz", "manual"] as const;

const input = z.object({
  course_ids: z.array(z.string().uuid()).min(1).max(20),
  coupon_code: z.string().trim().min(1).max(50).nullable().optional(),
  payment_provider: z.enum(PROVIDERS).default("manual"),
});

/**
 * Sandbox checkout: applies optional coupon, creates order + items,
 * marks paid (sandbox bKash/SSLCommerz/manual), enrolls, bumps coupon use.
 */
export const checkoutCart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => input.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Load courses (RLS: only published courses readable).
    const { data: courses, error: cErr } = await supabase
      .from("courses")
      .select("id, slug, title, price, sale_price, currency")
      .in("id", data.course_ids);
    if (cErr) throw new Error(cErr.message);
    if (!courses || courses.length === 0) throw new Error("No valid courses");

    // Filter out courses the user is already enrolled in.
    const { data: existing } = await supabase
      .from("enrollments")
      .select("course_id")
      .eq("user_id", userId)
      .in("course_id", courses.map((c) => c.id));
    const enrolledSet = new Set((existing ?? []).map((e) => e.course_id));
    const toBuy = courses.filter((c) => !enrolledSet.has(c.id));

    if (toBuy.length === 0) {
      return { order_id: null, enrolled_course_ids: [], already_enrolled: true };
    }

    const currency = toBuy[0].currency ?? "BDT";
    const subtotal = toBuy.reduce(
      (sum, c) => sum + Number(c.sale_price ?? c.price),
      0,
    );

    // Optional coupon application.
    let couponId: string | null = null;
    let discount = 0;
    if (data.coupon_code) {
      const code = data.coupon_code.trim().toUpperCase();
      const { data: coupon } = await supabase
        .from("coupons")
        .select("id, discount_type, discount_value, max_uses, used_count, expires_at, is_active")
        .eq("code", code)
        .maybeSingle();
      if (!coupon || !coupon.is_active) throw new Error("কুপন অবৈধ");
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date())
        throw new Error("কুপনের মেয়াদ শেষ");
      if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses)
        throw new Error("কুপনের সীমা শেষ");
      const v = Number(coupon.discount_value);
      discount =
        coupon.discount_type === "percent"
          ? Math.min(subtotal, (subtotal * v) / 100)
          : Math.min(subtotal, v);
      couponId = coupon.id;
    }
    const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

    // 1. Create order (sandbox flow → paid immediately).
    const { data: order, error: oErr } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        total,
        currency,
        status: "paid",
        payment_provider: data.payment_provider,
        payment_ref: `sandbox-${data.payment_provider}-${Date.now()}`,
        coupon_id: couponId,
        paid_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (oErr || !order) throw new Error(oErr?.message ?? "Failed to create order");


    // 2. Create order_items.
    const { error: oiErr } = await supabase.from("order_items").insert(
      toBuy.map((c) => ({
        order_id: order.id,
        course_id: c.id,
        unit_price: Number(c.sale_price ?? c.price),
        quantity: 1,
      })),
    );
    if (oiErr) throw new Error(oiErr.message);

    // 3. Enroll user in each course.
    const { error: enrErr } = await supabase.from("enrollments").insert(
      toBuy.map((c) => ({ user_id: userId, course_id: c.id })),
    );
    if (enrErr) throw new Error(enrErr.message);

    // 4. Bump coupon usage (best-effort).
    if (couponId) {
      const { data: cur } = await supabase
        .from("coupons")
        .select("used_count")
        .eq("id", couponId)
        .maybeSingle();
      if (cur) {
        await supabase
          .from("coupons")
          .update({ used_count: (cur.used_count ?? 0) + 1 })
          .eq("id", couponId);
      }
    }

    return {
      order_id: order.id,
      enrolled_course_ids: toBuy.map((c) => c.id),
      already_enrolled: false,
    };
  });


/** List current user's orders for /dashboard/orders. */
export const listMyOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const { data: orders, error } = await supabase
      .from("orders")
      .select("id, placed_at, paid_at, total, currency, status, payment_provider")
      .eq("user_id", userId)
      .order("placed_at", { ascending: false });
    if (error) throw new Error(error.message);

    if (!orders || orders.length === 0) return { orders: [] };

    const { data: items } = await supabase
      .from("order_items")
      .select("order_id, course_id, unit_price")
      .in(
        "order_id",
        orders.map((o) => o.id),
      );

    const courseIds = Array.from(new Set((items ?? []).map((i) => i.course_id)));
    const { data: courses } = courseIds.length
      ? await supabase.from("courses").select("id, slug, title").in("id", courseIds)
      : { data: [] as Array<{ id: string; slug: string; title: string }> };

    const courseById = new Map((courses ?? []).map((c) => [c.id, c]));
    const itemsByOrder = new Map<string, Array<{ course_id: string; unit_price: number; title: string | null; slug: string | null }>>();
    for (const it of items ?? []) {
      const c = courseById.get(it.course_id);
      const arr = itemsByOrder.get(it.order_id) ?? [];
      arr.push({
        course_id: it.course_id,
        unit_price: Number(it.unit_price),
        title: c?.title ?? null,
        slug: c?.slug ?? null,
      });
      itemsByOrder.set(it.order_id, arr);
    }

    return {
      orders: orders.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) ?? [],
      })),
    };
  });
