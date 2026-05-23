import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin"])
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin role required");
}

async function assertStaff(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin", "moderator"]);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Forbidden: staff role required");
}

const idSchema = z.object({ id: z.string().uuid() });

// ============ USERS / ROLES ============
export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, user_id, display_name, avatar_url, bio, locale, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    const { data: roles } = await supabase.from("user_roles").select("user_id, role");
    const rolesMap = new Map<string, string[]>();
    (roles ?? []).forEach((r: any) => {
      const arr = rolesMap.get(r.user_id) ?? [];
      arr.push(r.role);
      rolesMap.set(r.user_id, arr);
    });
    return {
      users: (profiles ?? []).map((p: any) => ({ ...p, roles: rolesMap.get(p.user_id) ?? [] })),
    };
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      user_id: z.string().uuid(),
      role: z.enum(["student", "instructor", "moderator", "admin"]),
      enabled: z.boolean(),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    if (data.enabled) {
      const { error } = await supabase
        .from("user_roles")
        .upsert({ user_id: data.user_id, role: data.role }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.user_id)
        .eq("role", data.role);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

// ============ COURSES ADMIN ============
export const listAllCourses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ status: z.string().optional() }).parse(raw ?? {}))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    let q = supabase
      .from("courses")
      .select("id, title, slug, status, price, instructor_id, created_at, published_at")
      .order("created_at", { ascending: false });
    if (data.status) q = q.eq("status", data.status);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return { courses: rows ?? [] };
  });

export const setCourseStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(["draft", "published", "archived"]),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    const patch: any = { status: data.status };
    if (data.status === "published") patch.published_at = new Date().toISOString();
    const { error } = await supabase.from("courses").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Generic CRUD tables. NOTE: `settings` is intentionally excluded — it holds
// SMTP/payment secrets and must only be edited via the dedicated
// upsertSetting handler (admin-only). `orders` and `refunds` are also
// excluded from generic writes and have admin-only handlers below.
const allowedTables = new Set([
  "categories",
  "blog_categories",
  "blog_posts",
  "comments",
  "pages",
  "homepage_sections",
  "testimonials",
  "usps",
  "announcements",
  "support_tickets",
  "support_replies",
  "discussions",
]);

// Columns the generic CRUD will accept per table. Any other key passed in
// `values` is silently dropped to prevent moderators from writing arbitrary
// fields like `user_id`, `instructor_id`, `is_staff`, etc.
const allowedColumns: Record<string, Set<string>> = {
  categories: new Set(["name", "slug", "description", "icon", "sort_order", "is_active"]),
  blog_categories: new Set(["name", "slug", "description", "sort_order"]),
  blog_posts: new Set([
    "title", "slug", "excerpt", "content", "cover_image_url",
    "category_id", "status", "is_featured", "published_at", "tags",
  ]),
  comments: new Set(["body", "is_approved", "is_flagged"]),
  pages: new Set(["title", "slug", "content", "status", "meta_title", "meta_description"]),
  homepage_sections: new Set(["section_key", "title", "subtitle", "config", "sort_order", "is_active"]),
  testimonials: new Set(["author_name", "author_role", "quote", "avatar_url", "rating", "sort_order", "is_active"]),
  usps: new Set(["icon", "title", "description", "sort_order", "is_active"]),
  announcements: new Set(["title", "body", "link_url", "starts_at", "ends_at", "is_active"]),
  support_tickets: new Set(["status", "priority", "assigned_to"]),
  support_replies: new Set(["body"]),
  discussions: new Set(["is_pinned", "title", "body"]),
};

function pickAllowed(table: string, values: Record<string, unknown>): Record<string, unknown> {
  const cols = allowedColumns[table];
  if (!cols) return {};
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(values)) if (cols.has(k)) out[k] = values[k];
  return out;
}

function guardTable(table: string) {
  if (!allowedTables.has(table)) throw new Error(`Table not allowed: ${table}`);
}

export const adminList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      table: z.string(),
      orderBy: z.string().optional(),
      ascending: z.boolean().optional(),
      limit: z.number().int().min(1).max(500).optional(),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    guardTable(data.table);
    let q = supabase.from(data.table).select("*").limit(data.limit ?? 200);
    if (data.orderBy) q = q.order(data.orderBy, { ascending: data.ascending ?? false });
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return { rows: rows ?? [] };
  });

export const adminInsert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ table: z.string(), values: z.record(z.string(), z.any()) }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    guardTable(data.table);
    const safe = pickAllowed(data.table, data.values);
    const { error, data: row } = await supabase.from(data.table).insert(safe).select().single();
    if (error) throw new Error(error.message);
    return { row };
  });

export const adminUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      table: z.string(),
      id: z.string(),
      values: z.record(z.string(), z.any()),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    guardTable(data.table);
    const safe = pickAllowed(data.table, data.values);
    const { error } = await supabase.from(data.table).update(safe).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDelete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ table: z.string(), id: z.string() }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    guardTable(data.table);
    const { error } = await supabase.from(data.table).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ SETTINGS (key-value) ============
export const getSetting = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ key: z.string().min(1).max(100) }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { data: row } = await supabase.from("settings").select("*").eq("key", data.key).maybeSingle();
    return { value: row?.value ?? null };
  });

export const upsertSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      key: z.string().min(1).max(100),
      value: z.any(),
      is_public: z.boolean().optional(),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { error } = await supabase
      .from("settings")
      .upsert({ key: data.key, value: data.value, is_public: data.is_public ?? false }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ ANALYTICS ============
export const getAdminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: orders } = await supabase
      .from("orders")
      .select("total, status, placed_at")
      .gte("placed_at", since);
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("enrolled_at, course_id")
      .gte("enrolled_at", since);
    const { data: topCourses } = await supabase
      .from("courses")
      .select("id, title, status")
      .order("created_at", { ascending: false })
      .limit(5);

    const byDay = new Map<string, { revenue: number; orders: number }>();
    (orders ?? []).forEach((o: any) => {
      const d = new Date(o.placed_at).toISOString().slice(0, 10);
      const cur = byDay.get(d) ?? { revenue: 0, orders: 0 };
      cur.orders += 1;
      if (o.status === "paid") cur.revenue += Number(o.total || 0);
      byDay.set(d, cur);
    });
    const series = Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, ...v }));

    return {
      series,
      totals: {
        revenue: series.reduce((s, x) => s + x.revenue, 0),
        orders: orders?.length ?? 0,
        enrollments: enrollments?.length ?? 0,
      },
      topCourses: topCourses ?? [],
    };
  });

export const adminReplySupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ ticket_id: z.string().uuid(), body: z.string().min(1).max(5000) }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    const { error } = await supabase
      .from("support_replies")
      .insert({ ticket_id: data.ticket_id, body: data.body, is_staff: true, user_id: userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ ORDERS (admin only) ============
export const adminListOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("placed_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return { rows: data ?? [] };
  });

export const adminSetOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(["pending", "paid", "failed", "refunded", "cancelled"]),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const patch: any = { status: data.status };
    if (data.status === "paid") patch.paid_at = new Date().toISOString();
    if (data.status === "refunded") patch.paid_at = null;
    const { error } = await supabase.from("orders").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ REFUNDS (admin only) ============
export const adminListRefunds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertStaff(supabase, userId);
    const { data, error } = await supabase
      .from("refunds")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return { rows: data ?? [] };
  });

export const adminSetRefundStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(["requested", "approved", "rejected", "processed"]),
    }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { error } = await supabase
      .from("refunds")
      .update({ status: data.status, processed_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
