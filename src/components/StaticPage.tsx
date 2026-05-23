import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getPage } from "@/lib/pages.functions";

interface Props {
  slug: string;
  fallbackTitle: string;
  fallbackBody?: string;
}

export function StaticPage({ slug, fallbackTitle, fallbackBody }: Props) {
  const fn = useServerFn(getPage);
  const { data, isLoading } = useQuery({
    queryKey: ["page", slug],
    queryFn: () => fn({ data: { slug } }),
    staleTime: 5 * 60 * 1000,
  });
  const page = data?.page;
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 md:px-8 md:py-24">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-5xl">
        {page?.title ?? fallbackTitle}
      </h1>
      <div className="prose prose-neutral mt-8 max-w-none text-base leading-relaxed">
        {isLoading ? (
          <p className="text-muted-foreground">লোড হচ্ছে…</p>
        ) : page?.content ? (
          <div dangerouslySetInnerHTML={{ __html: page.content }} />
        ) : (
          <p className="whitespace-pre-line text-muted-foreground">
            {fallbackBody ?? "এই পেজের কন্টেন্ট শীঘ্রই আসছে।"}
          </p>
        )}
      </div>
    </article>
  );
}
