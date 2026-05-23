import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin role required");
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);

    const sinceIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      coursesAll,
      coursesPending,
      enrollments,
      orders30,
      pendingOrders,
      users,
      tickets,
      refunds,
      revenue30,
    ] = await Promise.all([
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "draft"),
      supabase.from("enrollments").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("id", { count: "exact", head: true }).gte("placed_at", sinceIso),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("refunds").select("id", { count: "exact", head: true }).eq("status", "requested"),
      supabase.from("orders").select("total").eq("status", "paid").gte("placed_at", sinceIso),
    ]);

    const revenueTotal = (revenue30.data || []).reduce(
      (sum: number, r: any) => sum + Number(r.total || 0),
      0,
    );

    const { data: recentOrders } = await supabase
      .from("orders")
      .select("id, total, status, placed_at, user_id, currency")
      .order("placed_at", { ascending: false })
      .limit(8);

    return {
      counts: {
        courses: coursesAll.count ?? 0,
        coursesPending: coursesPending.count ?? 0,
        enrollments: enrollments.count ?? 0,
        users: users.count ?? 0,
        orders30: orders30.count ?? 0,
        pendingOrders: pendingOrders.count ?? 0,
        openTickets: tickets.count ?? 0,
        refundsRequested: refunds.count ?? 0,
      },
      revenue30: revenueTotal,
      recentOrders: recentOrders ?? [],
    };
  });
