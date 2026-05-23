import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase as supabaseAdmin } from "@/integrations/supabase/client";

export const listPublishedCourses = createServerFn({ method: "GET" })
  .inputValidator((input: { limit?: number; categorySlug?: string } | undefined) =>
    z
      .object({
        limit: z.number().int().min(1).max(100).optional(),
        categorySlug: z.string().min(1).max(100).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    let categoryId: string | undefined;
    if (data.categorySlug) {
      const { data: cat } = await supabaseAdmin
        .from("categories")
        .select("id")
        .eq("slug", data.categorySlug)
        .maybeSingle();
      categoryId = cat?.id;
    }

    let query = supabaseAdmin
      .from("courses")
      .select(
        "id, slug, title, subtitle, thumbnail_url, price, sale_price, currency, level, duration_minutes, category_id",
      )
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (categoryId) query = query.eq("category_id", categoryId);
    if (data.limit) query = query.limit(data.limit);

    const { data: courses, error } = await query;
    if (error) throw new Error(error.message);

    const { data: categories } = await supabaseAdmin
      .from("categories")
      .select("id, slug, name")
      .order("sort_order");

    return { courses: courses ?? [], categories: categories ?? [] };
  });

export const getCourseBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) =>
    z.object({ slug: z.string().min(1).max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { data: course, error } = await supabaseAdmin
      .from("courses")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!course) return { course: null, sections: [], instructor: null };

    const { data: sections } = await supabaseAdmin
      .from("course_sections")
      .select("id, title, sort_order")
      .eq("course_id", course.id)
      .order("sort_order");

    const sectionIds = (sections ?? []).map((s) => s.id);
    const { data: lessons } = sectionIds.length
      ? await supabaseAdmin
          .from("lessons")
          .select("id, section_id, title, duration_seconds, sort_order, is_free_preview")
          .in("section_id", sectionIds)
          .order("sort_order")
      : { data: [] };

    const sectionsWithLessons = (sections ?? []).map((s) => ({
      ...s,
      lessons: (lessons ?? []).filter((l) => l.section_id === s.id),
    }));

    const { data: instructor } = await supabaseAdmin
      .from("profiles")
      .select("display_name, avatar_url, bio")
      .eq("user_id", course.instructor_id)
      .maybeSingle();

    return { course, sections: sectionsWithLessons, instructor };
  });
