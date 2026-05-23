import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import * as Icons from "lucide-react";
import { Star } from "lucide-react";

import { CourseCard } from "@/components/CourseCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getHomepageData } from "@/lib/homepage.functions";

const homepageQuery = queryOptions({
  queryKey: ["homepage"],
  queryFn: () => getHomepageData(),
});

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(homepageQuery),
  component: Index,
});

type SectionPayload = { title?: string; subtitle?: string; badge?: string; ctaPrimary?: string; ctaSecondary?: string };

function getSection(sections: Array<{ section_key: string; payload: unknown }>, key: string): SectionPayload {
  return (sections.find((s) => s.section_key === key)?.payload as SectionPayload) ?? {};
}

function Icon({ name, className }: { name?: string | null; className?: string }) {
  if (!name) return null;
  const pascal = name
    .split("-")
    .map((p) => p[0]?.toUpperCase() + p.slice(1))
    .join("");
  const Comp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[pascal];
  return Comp ? <Comp className={className} /> : null;
}

function Index() {
  const { data } = useSuspenseQuery(homepageQuery);
  const hero = getSection(data.sections, "hero");
  const uspSection = getSection(data.sections, "usps");
  const featured = getSection(data.sections, "featured-courses");
  const testimonialsSection = getSection(data.sections, "testimonials");

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 py-20 text-center md:px-8 md:py-32">
        {hero.badge ? (
          <Badge variant="outline" className="mb-6 rounded-full border-foreground/30 px-3 py-1 text-xs font-medium">
            {hero.badge}
          </Badge>
        ) : null}
        <h1 className="mx-auto max-w-3xl font-display text-5xl font-bold leading-[1.1] tracking-tight md:text-7xl">
          {hero.title ?? "জ্ঞান অর্জনের একটি নিখুঁত প্ল্যাটফর্ম"}
        </h1>
        {hero.subtitle ? (
          <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground md:text-lg">{hero.subtitle}</p>
        ) : null}
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-xl px-6">
            <Link to="/courses">{hero.ctaPrimary ?? "কোর্স দেখুন"}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-xl px-6">
            <Link to="/auth/signup">{hero.ctaSecondary ?? "বিনামূল্যে শুরু করুন"}</Link>
          </Button>
        </div>
      </section>

      {/* USPs */}
      {data.usps.length ? (
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-14 md:px-8 md:py-20">
            <div className="mb-10 text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
                {uspSection.title ?? "কেন শিক্ষাপথ?"}
              </h2>
              {uspSection.subtitle ? (
                <p className="mt-2 text-muted-foreground">{uspSection.subtitle}</p>
              ) : null}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {data.usps.map((u) => (
                <Card key={u.id} className="rounded-2xl border-border shadow-none">
                  <CardContent className="space-y-3 p-6">
                    <Icon name={u.icon} className="h-7 w-7" />
                    <h3 className="font-display text-lg font-semibold">{u.title}</h3>
                    {u.description ? (
                      <p className="text-sm text-muted-foreground">{u.description}</p>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Featured Courses */}
      {data.featuredCourses.length ? (
        <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
                {featured.title ?? "জনপ্রিয় কোর্সসমূহ"}
              </h2>
              {featured.subtitle ? (
                <p className="mt-2 text-muted-foreground">{featured.subtitle}</p>
              ) : null}
            </div>
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/courses">সব কোর্স দেখুন</Link>
            </Button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.featuredCourses.map((c) => (
              <CourseCard key={c.id} {...c} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Testimonials */}
      {data.testimonials.length ? (
        <section className="border-t border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-20">
            <div className="mb-10 text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
                {testimonialsSection.title ?? "শিক্ষার্থীরা যা বলছেন"}
              </h2>
              {testimonialsSection.subtitle ? (
                <p className="mt-2 text-muted-foreground">{testimonialsSection.subtitle}</p>
              ) : null}
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.testimonials.map((t) => (
                <Card key={t.id} className="rounded-2xl border-border shadow-none">
                  <CardContent className="space-y-4 p-6">
                    <div className="flex gap-0.5">
                      {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-foreground text-foreground" />
                      ))}
                    </div>
                    <p className="leading-relaxed">"{t.body}"</p>
                    <div className="flex items-center gap-3 pt-2">
                      {t.avatar_url ? (
                        <img src={t.avatar_url} alt={t.author_name} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
                          {t.author_name.slice(0, 1)}
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{t.author_name}</p>
                        {t.author_role ? (
                          <p className="text-xs text-muted-foreground">{t.author_role}</p>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
