import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listBlogPosts } from "@/lib/blog.functions";

const searchSchema = z.object({
  category: z.string().optional(),
});

const postsQuery = (category?: string) =>
  queryOptions({
    queryKey: ["blog-posts", category ?? "all"],
    queryFn: () => listBlogPosts({ data: { categorySlug: category } }),
  });

export const Route = createFileRoute("/blog")({
  validateSearch: (search) => searchSchema.parse(search),
  loaderDeps: ({ search }) => ({ category: search.category }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(postsQuery(deps.category)),
  head: () => ({
    meta: [
      { title: "ব্লগ — শিক্ষাপথ" },
      {
        name: "description",
        content: "শেখা, ক্যারিয়ার এবং প্রযুক্তি বিষয়ে বাংলায় গভীর প্রবন্ধ।",
      },
    ],
  }),
  component: BlogListPage,
});

function formatDate(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BlogListPage() {
  const { category } = Route.useSearch();
  const { data } = useSuspenseQuery(postsQuery(category));
  const navigate = Route.useNavigate();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          জার্নাল
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">
          ব্লগ
        </h1>
        <p className="mt-4 text-sm text-muted-foreground md:text-base">
          শেখা, ক্যারিয়ার ও প্রযুক্তি বিষয়ে গভীর প্রবন্ধ
        </p>
      </header>

      {data.categories.length > 0 ? (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => navigate({ search: {} })}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
              !category
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            সব
          </button>
          {data.categories.map((c) => (
            <button
              key={c.id}
              onClick={() => navigate({ search: { category: c.slug } })}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                category === c.slug
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      ) : null}

      {data.posts.length === 0 ? (
        <Card className="mt-10 rounded-2xl border-border shadow-none">
          <CardContent className="p-12 text-center text-sm text-muted-foreground">
            কোনো পোস্ট পাওয়া যায়নি।
          </CardContent>
        </Card>
      ) : (
        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {data.posts.map((p) => (
            <Link
              key={p.id}
              to="/blog/$slug"
              params={{ slug: p.slug }}
              className="group block"
            >
              <article className="space-y-4">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-muted">
                  {p.cover_image_url ? (
                    <img
                      src={p.cover_image_url}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <div className="space-y-2">
                  {p.category ? (
                    <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider">
                      {p.category.name}
                    </Badge>
                  ) : null}
                  <h2 className="font-display text-lg font-semibold leading-snug transition-colors group-hover:text-foreground/70 line-clamp-2">
                    {p.title}
                  </h2>
                  {p.excerpt ? (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {p.excerpt}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                    <span>{p.author?.display_name ?? "শিক্ষাপথ"}</span>
                    <span>·</span>
                    <span>{formatDate(p.published_at)}</span>
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
