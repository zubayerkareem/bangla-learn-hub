import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

export const getPage = createServerFn({ method: "GET" })
  .inputValidator((raw) => z.object({ slug: z.string().min(1).max(100) }).parse(raw))
  .handler(async ({ data }) => {
    const client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
    );
    const { data: row } = await client
      .from("pages")
      .select("title, content, slug, is_published, updated_at")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    return { page: row };
  });
