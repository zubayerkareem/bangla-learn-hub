import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const genCertNumber = () =>
  `CERT-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export const listMyCertificates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: certs, error } = await supabase
      .from("certificates")
      .select("id, course_id, certificate_number, issued_at")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false });
    if (error) throw new Error(error.message);

    const courseIds = (certs ?? []).map((c) => c.course_id);
    const { data: courses } = courseIds.length
      ? await supabase.from("courses").select("id, slug, title, thumbnail_url").in("id", courseIds)
      : { data: [] as { id: string; slug: string; title: string; thumbnail_url: string | null }[] };
    const map: Record<string, { slug: string; title: string; thumbnail_url: string | null }> = {};
    for (const c of courses ?? []) map[c.id] = c;

    const { data: enr } = await supabase
      .from("enrollments")
      .select("course_id, progress_percent, completed_at")
      .eq("user_id", userId);

    const claimable = (enr ?? []).filter(
      (e) => e.progress_percent >= 100 && !certs?.find((c) => c.course_id === e.course_id),
    );
    const claimCourseIds = claimable.map((c) => c.course_id);
    const { data: claimCourses } = claimCourseIds.length
      ? await supabase.from("courses").select("id, slug, title, thumbnail_url").in("id", claimCourseIds)
      : { data: [] as { id: string; slug: string; title: string; thumbnail_url: string | null }[] };

    return {
      certificates: (certs ?? []).map((c) => ({ ...c, course: map[c.course_id] ?? null })),
      claimable: claimCourses ?? [],
    };
  });

export const claimCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ courseId: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: enr } = await supabase
      .from("enrollments")
      .select("progress_percent")
      .eq("user_id", userId)
      .eq("course_id", data.courseId)
      .maybeSingle();
    if (!enr || enr.progress_percent < 100) throw new Error("Course not yet completed");

    const { data: existing } = await supabase
      .from("certificates")
      .select("id")
      .eq("user_id", userId)
      .eq("course_id", data.courseId)
      .maybeSingle();
    if (existing) return { id: existing.id };

    const { data: row, error } = await supabase
      .from("certificates")
      .insert({
        user_id: userId,
        course_id: data.courseId,
        certificate_number: genCertNumber(),
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const getCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: cert, error } = await supabase
      .from("certificates")
      .select("id, user_id, course_id, certificate_number, issued_at")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);

    const [{ data: course }, { data: profile }] = await Promise.all([
      supabase.from("courses").select("title, slug, duration_minutes").eq("id", cert.course_id).single(),
      supabase.from("profiles").select("display_name").eq("user_id", cert.user_id).single(),
    ]);

    return { certificate: cert, course, recipient: profile };
  });
