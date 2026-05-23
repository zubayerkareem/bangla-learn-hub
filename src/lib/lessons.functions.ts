import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const slugInput = z.object({ slug: z.string().min(1).max(255) });

/** Course player data — requires the user to be enrolled. */
export const getCoursePlayer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => slugInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: course, error: cErr } = await supabase
      .from("courses")
      .select("id, slug, title, subtitle, thumbnail_url, instructor_id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (cErr) throw new Error(cErr.message);
    if (!course) throw new Error("Course not found");

    // Verify enrollment (or ownership).
    const { data: enr } = await supabase
      .from("enrollments")
      .select("id, progress_percent")
      .eq("user_id", userId)
      .eq("course_id", course.id)
      .maybeSingle();
    const isOwner = course.instructor_id === userId;
    if (!enr && !isOwner) throw new Error("You are not enrolled in this course");

    const { data: sections } = await supabase
      .from("course_sections")
      .select("id, title, sort_order")
      .eq("course_id", course.id)
      .order("sort_order");

    const sectionIds = (sections ?? []).map((s) => s.id);
    const { data: lessons } = sectionIds.length
      ? await supabase
          .from("lessons")
          .select("id, section_id, title, duration_seconds, sort_order")
          .in("section_id", sectionIds)
          .order("sort_order")
      : { data: [] };

    const { data: progressRows } = await supabase
      .from("lesson_progress")
      .select("lesson_id, completed_at, last_position_seconds")
      .eq("user_id", userId)
      .eq("course_id", course.id);

    const progressMap = new Map(
      (progressRows ?? []).map((p) => [p.lesson_id, p]),
    );

    const sectionsWithLessons = (sections ?? []).map((s) => ({
      ...s,
      lessons: (lessons ?? [])
        .filter((l) => l.section_id === s.id)
        .map((l) => ({
          ...l,
          completed: !!progressMap.get(l.id)?.completed_at,
          last_position_seconds:
            progressMap.get(l.id)?.last_position_seconds ?? 0,
        })),
    }));

    return {
      course,
      sections: sectionsWithLessons,
      enrollment: enr
        ? { id: enr.id, progress_percent: enr.progress_percent }
        : null,
    };
  });

const lessonInput = z.object({
  slug: z.string().min(1).max(255),
  lessonId: z.string().uuid(),
});

/** Single lesson + neighbor navigation. */
export const getLessonForPlayer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => lessonInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: course } = await supabase
      .from("courses")
      .select("id, slug, title, instructor_id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!course) throw new Error("Course not found");

    const { data: enr } = await supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", userId)
      .eq("course_id", course.id)
      .maybeSingle();
    if (!enr && course.instructor_id !== userId) {
      throw new Error("Not enrolled");
    }

    const { data: lesson, error: lErr } = await supabase
      .from("lessons")
      .select("id, course_id, section_id, title, content, video_url, duration_seconds, sort_order")
      .eq("id", data.lessonId)
      .eq("course_id", course.id)
      .maybeSingle();
    if (lErr) throw new Error(lErr.message);
    if (!lesson) throw new Error("Lesson not found");

    // Build a flat ordered list of lessons for prev/next.
    const { data: sections } = await supabase
      .from("course_sections")
      .select("id, sort_order")
      .eq("course_id", course.id)
      .order("sort_order");

    const sectionIds = (sections ?? []).map((s) => s.id);
    const sectionOrder = new Map(
      (sections ?? []).map((s) => [s.id, s.sort_order]),
    );

    const { data: allLessons } = sectionIds.length
      ? await supabase
          .from("lessons")
          .select("id, section_id, title, sort_order")
          .in("section_id", sectionIds)
      : { data: [] };

    const ordered = (allLessons ?? []).slice().sort((a, b) => {
      const sa = sectionOrder.get(a.section_id) ?? 0;
      const sb = sectionOrder.get(b.section_id) ?? 0;
      if (sa !== sb) return sa - sb;
      return a.sort_order - b.sort_order;
    });

    const idx = ordered.findIndex((l) => l.id === lesson.id);
    const prev = idx > 0 ? ordered[idx - 1] : null;
    const next = idx < ordered.length - 1 ? ordered[idx + 1] : null;

    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("completed_at, last_position_seconds")
      .eq("user_id", userId)
      .eq("lesson_id", lesson.id)
      .maybeSingle();

    return {
      course: { id: course.id, slug: course.slug, title: course.title },
      lesson,
      prev: prev ? { id: prev.id, title: prev.title } : null,
      next: next ? { id: next.id, title: next.title } : null,
      progress: progress ?? null,
      totalLessons: ordered.length,
      currentIndex: idx + 1,
    };
  });

const completeInput = z.object({
  course_id: z.string().uuid(),
  lesson_id: z.string().uuid(),
});

/** Mark a lesson as complete and update overall course progress %. */
export const markLessonComplete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => completeInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Upsert progress row (composite (user, lesson) — manual since no unique).
    const { data: existing } = await supabase
      .from("lesson_progress")
      .select("id")
      .eq("user_id", userId)
      .eq("lesson_id", data.lesson_id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("lesson_progress")
        .update({ completed_at: new Date().toISOString() })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("lesson_progress").insert({
        user_id: userId,
        lesson_id: data.lesson_id,
        course_id: data.course_id,
        completed_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
    }

    // Recompute course progress %.
    const { data: sections } = await supabase
      .from("course_sections")
      .select("id")
      .eq("course_id", data.course_id);
    const sectionIds = (sections ?? []).map((s) => s.id);

    const { count: total } = sectionIds.length
      ? await supabase
          .from("lessons")
          .select("id", { count: "exact", head: true })
          .in("section_id", sectionIds)
      : { count: 0 };

    const { count: done } = await supabase
      .from("lesson_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("course_id", data.course_id)
      .not("completed_at", "is", null);

    const pct = total && total > 0 ? Math.round(((done ?? 0) / total) * 100) : 0;

    await supabase
      .from("enrollments")
      .update({
        progress_percent: pct,
        completed_at: pct >= 100 ? new Date().toISOString() : null,
      })
      .eq("user_id", userId)
      .eq("course_id", data.course_id);

    return { ok: true, progress_percent: pct };
  });
