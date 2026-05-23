import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertCourseOwner, assertLiveClassOwner } from "./_authz.server";


export const listMyUpcomingClasses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: enr } = await supabase.from("enrollments").select("course_id").eq("user_id", userId);
    const ids = (enr ?? []).map((e) => e.course_id);
    if (!ids.length) return { classes: [], courses: [] };
    const { data: classes, error } = await supabase
      .from("live_classes")
      .select("id, course_id, title, description, scheduled_at, duration_minutes, meeting_url, status")
      .in("course_id", ids)
      .order("scheduled_at", { ascending: true });
    if (error) throw new Error(error.message);
    const { data: courses } = await supabase.from("courses").select("id, slug, title").in("id", ids);
    return { classes: classes ?? [], courses: courses ?? [] };
  });

export const listInstructorClasses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: courses } = await supabase
      .from("courses")
      .select("id, slug, title")
      .eq("instructor_id", userId);
    const ids = (courses ?? []).map((c) => c.id);
    if (!ids.length) return { classes: [], courses: [] };
    const { data: classes, error } = await supabase
      .from("live_classes")
      .select("id, course_id, title, description, scheduled_at, duration_minutes, meeting_url, status")
      .in("course_id", ids)
      .order("scheduled_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { classes: classes ?? [], courses: courses ?? [] };
  });

export const scheduleLiveClass = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        courseId: z.string().uuid(),
        title: z.string().min(3).max(200),
        description: z.string().max(1000).optional().nullable(),
        scheduledAt: z.string().datetime(),
        durationMinutes: z.number().int().min(5).max(600),
        meetingUrl: z.string().url().optional().nullable(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.courseId);
    const { error } = await supabase.from("live_classes").insert({
      course_id: data.courseId,
      instructor_id: userId,
      title: data.title,
      description: data.description ?? null,
      scheduled_at: data.scheduledAt,
      duration_minutes: data.durationMinutes,
      meeting_url: data.meetingUrl ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateLiveClassStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["scheduled", "live", "ended", "cancelled"]),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertLiveClassOwner(supabase, userId, data.id);
    const { error } = await supabase.from("live_classes").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLiveClass = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertLiveClassOwner(supabase, userId, data.id);
    const { error } = await supabase.from("live_classes").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
