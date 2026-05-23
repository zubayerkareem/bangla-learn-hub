import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getBlogPostBySlug } from "@/lib/blog.functions";

const postQuery = (slug: string) =>
  queryOptions({
    queryKey: ["blog-post", slug],
    queryFn: () => getBlogPostBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(postQuery(params.slug));
    if (!data.post) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) return { meta: [{ title: "পোস্ট পাওয়া যায়নি" }] };
    return {
      meta: [
        { title: `${post.title} — শিক্ষাপথ ব্লগ` },
        { name: "description", content: post.excerpt ?? post.title },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.excerpt ?? "" },
        ...(post.cover_image_url
          ? [
              { property: "og:image", content: post.cover_image_url },
              { name: "twitter:image", content: post.cover_image_url },
            ]
          : []),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">পোস্ট পাওয়া যায়নি</h1>
      <Link to="/blog" className="mt-4 inline-block text-sm text-muted-foreground hover:underline">
        ব্লগে ফিরে যান
      </Link>
    </div>
  ),
  component: BlogPostPage,
});

function formatDate(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BlogPostPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(postQuery(slug));
  const { post, category, author, related } = data;
  if (!post) return null;

  const initial = (author?.display_name ?? "শ").charAt(0).toUpperCase();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        সব পোস্ট
      </Link>

      <header className="mt-8 space-y-4">
        {category ? (
          <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider">
            {category.name}
          </Badge>
        ) : null}
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight md:text-5xl">
          {post.title}
        </h1>
        {post.excerpt ? (
          <p className="text-lg text-muted-foreground">{post.excerpt}</p>
        ) : null}
        <div className="flex items-center gap-3 pt-2">
          <Avatar className="h-10 w-10 border border-border">
            {author?.avatar_url ? <AvatarImage src={author.avatar_url} /> : null}
            <AvatarFallback className="bg-foreground text-background">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="text-sm">
            <p className="font-medium">{author?.display_name ?? "শিক্ষাপথ"}</p>
            <p className="text-xs text-muted-foreground">{formatDate(post.published_at)}</p>
          </div>
        </div>
      </header>

      {post.cover_image_url ? (
        <div className="mt-10 aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      {post.content ? (
        <div className="prose prose-neutral mt-10 max-w-none whitespace-pre-wrap text-base leading-relaxed text-foreground">
          {post.content}
        </div>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-20 border-t border-border pt-10">
          <h2 className="font-display text-xl font-semibold">আরও পড়ুন</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                to="/blog/$slug"
                params={{ slug: r.slug }}
                className="group block space-y-3"
              >
                <div className="aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                  {r.cover_image_url ? (
                    <img
                      src={r.cover_image_url}
                      alt={r.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <h3 className="font-display text-sm font-semibold leading-snug line-clamp-2 group-hover:text-foreground/70">
                  {r.title}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
