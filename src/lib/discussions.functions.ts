import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertDiscussionModerator } from "./_authz.server";


export const listDiscussions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ courseId: z.string().uuid().optional(), lessonId: z.string().uuid().optional() }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = supabase
      .from("discussions")
      .select("id, course_id, lesson_id, user_id, title, body, is_pinned, created_at, updated_at")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200);
    if (data.courseId) q = q.eq("course_id", data.courseId);
    if (data.lessonId) q = q.eq("lesson_id", data.lessonId);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);

    const userIds = Array.from(new Set((rows ?? []).map((r) => r.user_id)));
    const profiles: Record<string, { display_name: string | null; avatar_url: string | null }> = {};
    if (userIds.length) {
      const { data: p } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", userIds);
      for (const pr of p ?? []) profiles[pr.user_id] = pr;
    }

    const ids = (rows ?? []).map((r) => r.id);
    const replyCounts: Record<string, number> = {};
    if (ids.length) {
      const { data: rep } = await supabase
        .from("discussion_replies")
        .select("discussion_id")
        .in("discussion_id", ids);
      for (const r of rep ?? []) replyCounts[r.discussion_id] = (replyCounts[r.discussion_id] ?? 0) + 1;
    }

    return {
      discussions: (rows ?? []).map((r) => ({
        ...r,
        author: profiles[r.user_id] ?? null,
        reply_count: replyCounts[r.id] ?? 0,
      })),
    };
  });

export const getDiscussion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: d, error } = await supabase
      .from("discussions")
      .select("id, course_id, lesson_id, user_id, title, body, is_pinned, created_at")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);

    const { data: replies } = await supabase
      .from("discussion_replies")
      .select("id, user_id, body, created_at")
      .eq("discussion_id", data.id)
      .order("created_at", { ascending: true });

    const userIds = Array.from(new Set([d.user_id, ...(replies ?? []).map((r) => r.user_id)]));
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name, avatar_url")
      .in("user_id", userIds);
    const profileMap: Record<string, { display_name: string | null; avatar_url: string | null }> = {};
    for (const p of profiles ?? []) profileMap[p.user_id] = p;

    return {
      discussion: { ...d, author: profileMap[d.user_id] ?? null },
      replies: (replies ?? []).map((r) => ({ ...r, author: profileMap[r.user_id] ?? null })),
    };
  });

export const createDiscussion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z
      .object({
        courseId: z.string().uuid(),
        lessonId: z.string().uuid().nullable().optional(),
        title: z.string().min(3).max(200),
        body: z.string().min(1).max(5000),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("discussions")
      .insert({
        course_id: data.courseId,
        lesson_id: data.lessonId ?? null,
        user_id: userId,
        title: data.title,
        body: data.body,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const replyToDiscussion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ discussionId: z.string().uuid(), body: z.string().min(1).max(5000) }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("discussion_replies")
      .insert({ discussion_id: data.discussionId, user_id: userId, body: data.body });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const togglePinDiscussion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid(), pinned: z.boolean() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertDiscussionModerator(supabase, userId, data.id);
    const { error } = await supabase.from("discussions").update({ is_pinned: data.pinned }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMyDiscussionFeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: enr } = await supabase.from("enrollments").select("course_id").eq("user_id", userId);
    const ids = (enr ?? []).map((e) => e.course_id);
    if (!ids.length) return { discussions: [], courses: [] };
    const { data: rows } = await supabase
      .from("discussions")
      .select("id, course_id, title, body, is_pinned, created_at, user_id")
      .in("course_id", ids)
      .order("created_at", { ascending: false })
      .limit(50);
    const { data: courses } = await supabase
      .from("courses")
      .select("id, slug, title")
      .in("id", ids);
    return { discussions: rows ?? [], courses: courses ?? [] };
  });
