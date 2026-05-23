import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assertCourseOwner,
  assertSectionOwner,
  assertLessonOwner,
  hasRole,
} from "./_authz.server";


const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0980-\u09FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80) || `course-${Date.now()}`;

export const getMyInstructorContext = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const set = new Set((roles ?? []).map((r) => r.role));
    return {
      userId,
      isInstructor: set.has("instructor") || set.has("admin"),
      isAdmin: set.has("admin"),
      isModerator: set.has("moderator"),
    };
  });

export const listMyCourses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("courses")
      .select("id, slug, title, status, price, sale_price, currency, thumbnail_url, updated_at")
      .eq("instructor_id", userId)
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ids = (data ?? []).map((c) => c.id);
    const counts: Record<string, number> = {};
    if (ids.length) {
      const { data: enr } = await supabase
        .from("enrollments")
        .select("course_id")
        .in("course_id", ids);
      for (const r of enr ?? []) counts[r.course_id] = (counts[r.course_id] ?? 0) + 1;
    }
    return {
      courses: (data ?? []).map((c) => ({ ...c, students: counts[c.id] ?? 0 })),
    };
  });

const createInput = z.object({
  title: z.string().min(3).max(200),
  subtitle: z.string().max(300).nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  price: z.number().min(0).max(1000000),
  level: z.enum(["beginner", "intermediate", "advanced"]),
});

export const createCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => createInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const slug = slugify(data.title) + "-" + Math.random().toString(36).slice(2, 6);
    const { data: row, error } = await supabase
      .from("courses")
      .insert({
        title: data.title,
        slug,
        subtitle: data.subtitle ?? null,
        category_id: data.category_id ?? null,
        price: data.price,
        level: data.level,
        instructor_id: userId,
        status: "draft",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const getCourseForEdit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.id);
    const { data: course, error } = await supabase
      .from("courses")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!course) throw new Error("Course not found");

    const { data: sections } = await supabase
      .from("course_sections")
      .select("id, title, sort_order")
      .eq("course_id", data.id)
      .order("sort_order");

    const sectionIds = (sections ?? []).map((s) => s.id);
    const { data: lessons } = sectionIds.length
      ? await supabase
          .from("lessons")
          .select("id, section_id, title, video_url, duration_seconds, sort_order, is_free_preview, content")
          .in("section_id", sectionIds)
          .order("sort_order")
      : { data: [] };

    const { data: categories } = await supabase
      .from("categories")
      .select("id, name")
      .order("sort_order");

    return {
      course,
      categories: categories ?? [],
      sections: (sections ?? []).map((s) => ({
        ...s,
        lessons: (lessons ?? []).filter((l) => l.section_id === s.id),
      })),
    };
  });

const updateInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(3).max(200),
  subtitle: z.string().max(300).nullable(),
  description: z.string().max(10000).nullable(),
  thumbnail_url: z.string().url().max(1000).nullable(),
  trailer_url: z.string().url().max(1000).nullable(),
  category_id: z.string().uuid().nullable(),
  price: z.number().min(0).max(1000000),
  sale_price: z.number().min(0).max(1000000).nullable(),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.string().min(2).max(10),
  status: z.enum(["draft", "published", "archived"]),
});

export const updateCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => updateInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.id);
    const { id, ...patch } = data;
    // Only admin may publish; instructors create as draft/archived
    if (patch.status === "published" && !(await hasRole(supabase, userId, ["admin"]))) {
      const { data: existing } = await supabase
        .from("courses")
        .select("status")
        .eq("id", id)
        .maybeSingle();
      if (!existing || existing.status !== "published") {
        throw new Error("Forbidden: only admins can publish a course");
      }
    }
    const update = {
      ...patch,
      ...(patch.status === "published" ? { published_at: new Date().toISOString() } : {}),
    };
    const { error } = await supabase.from("courses").update(update).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.id);
    const { error } = await supabase.from("courses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Sections
export const createSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({ course_id: z.string().uuid(), title: z.string().min(1).max(200) })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.course_id);
    const { data: existing } = await supabase
      .from("course_sections")
      .select("sort_order")
      .eq("course_id", data.course_id)
      .order("sort_order", { ascending: false })
      .limit(1);
    const next = (existing?.[0]?.sort_order ?? -1) + 1;
    const { data: row, error } = await supabase
      .from("course_sections")
      .insert({ course_id: data.course_id, title: data.title, sort_order: next })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ id: z.string().uuid(), title: z.string().min(1).max(200) }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertSectionOwner(context.supabase, context.userId, data.id);
    const { error } = await context.supabase
      .from("course_sections")
      .update({ title: data.title })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertSectionOwner(context.supabase, context.userId, data.id);
    const { error } = await context.supabase
      .from("course_sections")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Lessons
const lessonInput = z.object({
  course_id: z.string().uuid(),
  section_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  video_url: z.string().url().max(1000).nullable().optional(),
  content: z.string().max(20000).nullable().optional(),
  duration_seconds: z.number().int().min(0).max(86400).default(0),
  is_free_preview: z.boolean().default(false),
});

export const createLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => lessonInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.course_id);
    await assertSectionOwner(supabase, userId, data.section_id);
    const { data: existing } = await supabase
      .from("lessons")
      .select("sort_order")
      .eq("section_id", data.section_id)
      .order("sort_order", { ascending: false })
      .limit(1);
    const next = (existing?.[0]?.sort_order ?? -1) + 1;
    const { data: row, error } = await supabase
      .from("lessons")
      .insert({
        course_id: data.course_id,
        section_id: data.section_id,
        title: data.title,
        video_url: data.video_url ?? null,
        content: data.content ?? null,
        duration_seconds: data.duration_seconds,
        is_free_preview: data.is_free_preview,
        sort_order: next,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        id: z.string().uuid(),
        title: z.string().min(1).max(200),
        video_url: z.string().url().max(1000).nullable(),
        content: z.string().max(20000).nullable(),
        duration_seconds: z.number().int().min(0).max(86400),
        is_free_preview: z.boolean(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertLessonOwner(context.supabase, context.userId, data.id);
    const { id, ...patch } = data;
    const { error } = await context.supabase.from("lessons").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertLessonOwner(context.supabase, context.userId, data.id);
    const { error } = await context.supabase.from("lessons").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Students
export const listCourseStudents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ course_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertCourseOwner(supabase, userId, data.course_id);
    const { data: enrollments, error } = await supabase
      .from("enrollments")
      .select("id, user_id, enrolled_at, progress_percent, completed_at")
      .eq("course_id", data.course_id)
      .order("enrolled_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ids = (enrollments ?? []).map((e) => e.user_id);
    const { data: profiles } = ids.length
      ? await supabase
          .from("profiles")
          .select("user_id, display_name, avatar_url")
          .in("user_id", ids)
      : { data: [] };
    const byId = new Map((profiles ?? []).map((p) => [p.user_id, p]));
    return {
      students: (enrollments ?? []).map((e) => ({
        ...e,
        profile: byId.get(e.user_id) ?? null,
      })),
    };
  });
