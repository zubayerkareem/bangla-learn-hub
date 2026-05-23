import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase as anonClient } from "@/integrations/supabase/client";

export const listBlogPosts = createServerFn({ method: "GET" })
  .inputValidator((input: { categorySlug?: string; limit?: number } | undefined) =>
    z
      .object({
        categorySlug: z.string().min(1).max(100).optional(),
        limit: z.number().int().min(1).max(50).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    let categoryId: string | undefined;
    if (data.categorySlug) {
      const { data: cat } = await anonClient
        .from("blog_categories")
        .select("id")
        .eq("slug", data.categorySlug)
        .maybeSingle();
      categoryId = cat?.id;
    }

    let q = anonClient
      .from("blog_posts")
      .select("id, slug, title, excerpt, cover_image_url, published_at, category_id, author_id")
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (categoryId) q = q.eq("category_id", categoryId);
    if (data.limit) q = q.limit(data.limit);

    const { data: posts, error } = await q;
    if (error) throw new Error(error.message);

    const { data: categories } = await anonClient
      .from("blog_categories")
      .select("id, slug, name")
      .order("name");

    const catMap = new Map((categories ?? []).map((c) => [c.id, c]));

    const authorIds = Array.from(
      new Set((posts ?? []).map((p) => p.author_id).filter(Boolean)),
    );
    const { data: authors } = authorIds.length
      ? await anonClient
          .from("profiles")
          .select("user_id, display_name, avatar_url")
          .in("user_id", authorIds)
      : { data: [] };
    const authorMap = new Map((authors ?? []).map((a) => [a.user_id, a]));

    return {
      posts: (posts ?? []).map((p) => ({
        ...p,
        category: p.category_id ? catMap.get(p.category_id) ?? null : null,
        author: authorMap.get(p.author_id) ?? null,
      })),
      categories: categories ?? [],
    };
  });

export const getBlogPostBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) =>
    z.object({ slug: z.string().min(1).max(255) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { data: post, error } = await anonClient
      .from("blog_posts")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!post) return { post: null, category: null, author: null, related: [] };

    const [{ data: category }, { data: author }] = await Promise.all([
      post.category_id
        ? anonClient
            .from("blog_categories")
            .select("id, slug, name")
            .eq("id", post.category_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      anonClient
        .from("profiles")
        .select("user_id, display_name, avatar_url, bio")
        .eq("user_id", post.author_id)
        .maybeSingle(),
    ]);

    const { data: related } = await anonClient
      .from("blog_posts")
      .select("id, slug, title, excerpt, cover_image_url, published_at")
      .eq("status", "published")
      .neq("id", post.id)
      .eq("category_id", post.category_id ?? "00000000-0000-0000-0000-000000000000")
      .order("published_at", { ascending: false })
      .limit(3);

    return { post, category, author, related: related ?? [] };
  });
