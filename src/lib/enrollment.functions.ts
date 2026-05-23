import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase as anonClient } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const slugInput = z.object({ slug: z.string().min(1).max(255) });

/** Check enrollment status for current user (or null when unauthenticated). */
export const getEnrollmentStatus = createServerFn({ method: "POST" })
  .inputValidator((input) => slugInput.parse(input))
  .handler(async ({ data }) => {
    // Read course via anon client (public read; published only).
    const { data: course } = await anonClient
      .from("courses")
      .select("id, price, sale_price")
      .eq("slug", data.slug)
      .maybeSingle();

    if (!course) return { enrolled: false, courseId: null as string | null };

    // Get current user from bearer (optional — no requireSupabaseAuth here).
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const authHeader = getRequestHeader("authorization") || getRequestHeader("Authorization");
    if (!authHeader) return { enrolled: false, courseId: course.id };

    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: userData } = await anonClient.auth.getUser(token);
    if (!userData.user) return { enrolled: false, courseId: course.id };

    const { data: enr } = await anonClient
      .from("enrollments")
      .select("id")
      .eq("user_id", userData.user.id)
      .eq("course_id", course.id)
      .maybeSingle();

    return { enrolled: !!enr, courseId: course.id };
  });

/** Enroll the current user in a free course. */
export const enrollFree = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => slugInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: course, error: cErr } = await supabase
      .from("courses")
      .select("id, price, sale_price, title")
      .eq("slug", data.slug)
      .maybeSingle();
    if (cErr) throw new Error(cErr.message);
    if (!course) throw new Error("Course not found");

    const effective = Number(course.sale_price ?? course.price);
    if (effective > 0) {
      throw new Error("This course is not free. Please use checkout.");
    }

    // Idempotent: ignore conflict on (user_id, course_id) if it exists.
    const { data: existing } = await supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", userId)
      .eq("course_id", course.id)
      .maybeSingle();
    if (existing) return { enrolled: true, alreadyEnrolled: true };

    const { error } = await supabase
      .from("enrollments")
      .insert({ user_id: userId, course_id: course.id });
    if (error) throw new Error(error.message);

    return { enrolled: true, alreadyEnrolled: false };
  });

/** List current user's enrolled courses (for /dashboard/courses). */
export const listMyEnrollments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const { data: enrollments, error } = await supabase
      .from("enrollments")
      .select("id, enrolled_at, progress_percent, course_id")
      .eq("user_id", userId)
      .order("enrolled_at", { ascending: false });
    if (error) throw new Error(error.message);

    const courseIds = (enrollments ?? []).map((e) => e.course_id);
    if (courseIds.length === 0) return { items: [] };

    const { data: courses } = await supabase
      .from("courses")
      .select("id, slug, title, subtitle, thumbnail_url, level")
      .in("id", courseIds);

    const byId = new Map((courses ?? []).map((c) => [c.id, c]));
    return {
      items: (enrollments ?? []).map((e) => ({
        enrollment_id: e.id,
        enrolled_at: e.enrolled_at,
        progress_percent: e.progress_percent,
        course: byId.get(e.course_id) ?? null,
      })),
    };
  });
