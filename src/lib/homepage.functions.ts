import { createServerFn } from "@tanstack/react-start";

import { supabase as supabaseAdmin } from "@/integrations/supabase/client";

export const getHomepageData = createServerFn({ method: "GET" }).handler(async () => {
  const [usps, testimonials, courses, sections] = await Promise.all([
    supabaseAdmin
      .from("usps")
      .select("id, title, description, icon")
      .eq("is_active", true)
      .order("sort_order"),
    supabaseAdmin
      .from("testimonials")
      .select("id, author_name, author_role, body, rating, avatar_url")
      .eq("is_visible", true)
      .order("sort_order")
      .limit(6),
    supabaseAdmin
      .from("courses")
      .select("id, slug, title, subtitle, thumbnail_url, price, sale_price, currency, level")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(6),
    supabaseAdmin
      .from("homepage_sections")
      .select("section_key, title, payload, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return {
    usps: usps.data ?? [],
    testimonials: testimonials.data ?? [],
    featuredCourses: courses.data ?? [],
    sections: sections.data ?? [],
  };
});
