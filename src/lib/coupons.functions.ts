import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const couponSchema = z.object({
  code: z.string().trim().min(2).max(50).regex(/^[A-Z0-9_-]+$/i),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.number().min(0).max(1000000),
  max_uses: z.number().int().min(1).max(1000000).nullable().optional(),
  expires_at: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});

export const listCoupons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { coupons: data ?? [] };
  });

export const createCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => couponSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("coupons").insert({
      code: data.code.toUpperCase(),
      discount_type: data.discount_type,
      discount_value: data.discount_value,
      max_uses: data.max_uses ?? null,
      expires_at: data.expires_at ?? null,
      is_active: data.is_active ?? true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ id: z.string().uuid(), is_active: z.boolean() }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("coupons")
      .update({ is_active: data.is_active })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("coupons").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const validateCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      code: z.string().trim().min(1).max(50),
      subtotal: z.number().min(0),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: coupon, error } = await context.supabase
      .from("coupons")
      .select("id, code, discount_type, discount_value, max_uses, used_count, expires_at, is_active")
      .eq("code", data.code.toUpperCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!coupon) throw new Error("কুপন পাওয়া যায়নি");
    if (!coupon.is_active) throw new Error("কুপন সক্রিয় নয়");
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      throw new Error("কুপনের মেয়াদ শেষ");
    }
    if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) {
      throw new Error("কুপনের সীমা শেষ");
    }
    const value = Number(coupon.discount_value);
    const discount =
      coupon.discount_type === "percent"
        ? Math.min(data.subtotal, (data.subtotal * value) / 100)
        : Math.min(data.subtotal, value);
    return {
      coupon_id: coupon.id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: value,
      discount_amount: Math.round(discount * 100) / 100,
      final_total: Math.max(0, Math.round((data.subtotal - discount) * 100) / 100),
    };
  });
