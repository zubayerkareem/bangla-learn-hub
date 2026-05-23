import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assertAssignmentOwner,
  assertCourseOwner,
  assertSubmissionGradeable,
} from "./_authz.server";


// Instructor: list assignments for a course + submission counts
export const listCourseAssignments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ course_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.course_id);
    const { data: assignments, error } = await supabase
      .from("assignments")
      .select("id, title, description, due_at, max_score, created_at")
      .eq("course_id", data.course_id)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ids = (assignments ?? []).map((a) => a.id);
    const counts: Record<string, number> = {};
    if (ids.length) {
      const { data: subs } = await supabase
        .from("assignment_submissions")
        .select("assignment_id")
        .in("assignment_id", ids);
      for (const s of subs ?? []) counts[s.assignment_id] = (counts[s.assignment_id] ?? 0) + 1;
    }
    return {
      assignments: (assignments ?? []).map((a) => ({ ...a, submissions: counts[a.id] ?? 0 })),
    };
  });

const createInput = z.object({
  course_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).nullable().optional(),
  due_at: z.string().datetime().nullable().optional(),
  max_score: z.number().int().min(1).max(1000).default(100),
});

export const createAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => createInput.parse(raw))
  .handler(async ({ data, context }) => {
    await assertCourseOwner(context.supabase, context.userId, data.course_id);
    const { error } = await context.supabase.from("assignments").insert({
      course_id: data.course_id,
      title: data.title,
      description: data.description ?? null,
      due_at: data.due_at ?? null,
      max_score: data.max_score,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAssignmentOwner(context.supabase, context.userId, data.id);
    const { error } = await context.supabase.from("assignments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Instructor: list submissions for an assignment
export const listSubmissions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ assignment_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAssignmentOwner(supabase, userId, data.assignment_id);
    const { data: subs, error } = await supabase
      .from("assignment_submissions")
      .select("id, user_id, content, file_url, score, feedback, submitted_at, graded_at")
      .eq("assignment_id", data.assignment_id)
      .order("submitted_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ids = (subs ?? []).map((s) => s.user_id);
    const { data: profiles } = ids.length
      ? await supabase.from("profiles").select("user_id, display_name").in("user_id", ids)
      : { data: [] };
    const byId = new Map((profiles ?? []).map((p) => [p.user_id, p]));
    return {
      submissions: (subs ?? []).map((s) => ({ ...s, profile: byId.get(s.user_id) ?? null })),
    };
  });

export const gradeSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        id: z.string().uuid(),
        score: z.number().int().min(0).max(1000),
        feedback: z.string().max(2000).nullable(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertSubmissionGradeable(context.supabase, context.userId, data.id);
    const { error } = await context.supabase
      .from("assignment_submissions")
      .update({
        score: data.score,
        feedback: data.feedback,
        graded_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Student: list assignments across my enrolled courses
export const listMyAssignments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: enr } = await supabase
      .from("enrollments")
      .select("course_id")
      .eq("user_id", userId);
    const courseIds = (enr ?? []).map((e) => e.course_id);
    if (!courseIds.length) return { items: [] };

    const { data: assignments } = await supabase
      .from("assignments")
      .select("id, title, description, due_at, max_score, course_id")
      .in("course_id", courseIds)
      .order("due_at", { ascending: true });

    const { data: courses } = await supabase
      .from("courses")
      .select("id, slug, title")
      .in("id", courseIds);
    const cMap = new Map((courses ?? []).map((c) => [c.id, c]));

    const aIds = (assignments ?? []).map((a) => a.id);
    const { data: mySubs } = aIds.length
      ? await supabase
          .from("assignment_submissions")
          .select("id, assignment_id, score, submitted_at, graded_at")
          .eq("user_id", userId)
          .in("assignment_id", aIds)
      : { data: [] };
    const sMap = new Map((mySubs ?? []).map((s) => [s.assignment_id, s]));

    return {
      items: (assignments ?? []).map((a) => ({
        ...a,
        course: cMap.get(a.course_id) ?? null,
        submission: sMap.get(a.id) ?? null,
      })),
    };
  });

export const submitAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        assignment_id: z.string().uuid(),
        content: z.string().max(20000).nullable(),
        file_url: z.string().url().max(1000).nullable(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // upsert by (user_id, assignment_id)
    const { data: existing } = await supabase
      .from("assignment_submissions")
      .select("id")
      .eq("user_id", userId)
      .eq("assignment_id", data.assignment_id)
      .maybeSingle();
    if (existing) {
      const { error } = await supabase
        .from("assignment_submissions")
        .update({
          content: data.content,
          file_url: data.file_url,
          submitted_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("assignment_submissions").insert({
        user_id: userId,
        assignment_id: data.assignment_id,
        content: data.content,
        file_url: data.file_url,
      });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
