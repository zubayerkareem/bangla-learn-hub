import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Award, Clock, Globe, PlayCircle, ShoppingCart, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { getCourseBySlug } from "@/lib/courses.functions";
import { enrollFree, getEnrollmentStatus } from "@/lib/enrollment.functions";
import { useCart } from "@/lib/cart.store";
import { toBnNumber } from "@/lib/bn-number";

const courseQuery = (slug: string) =>
  queryOptions({
    queryKey: ["course", slug],
    queryFn: () => getCourseBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/courses/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(courseQuery(params.slug));
    if (!data.course) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const course = loaderData?.course;
    const title = course ? `${course.title} — শিক্ষাপথ` : "কোর্স — শিক্ষাপথ";
    const desc = course?.subtitle ?? course?.description?.slice(0, 160) ?? "";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        ...(course?.thumbnail_url
          ? [
              { property: "og:image", content: course.thumbnail_url },
              { name: "twitter:image", content: course.thumbnail_url },
            ]
          : []),
      ],
      links: course ? [{ rel: "canonical", href: `/courses/${course.slug}` }] : [],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">কোর্সটি খুঁজে পাওয়া যায়নি</h1>
      <p className="mt-3 text-muted-foreground">এই কোর্সটি সরিয়ে নেওয়া হয়েছে অথবা প্রকাশিত হয়নি।</p>
      <Button asChild className="mt-6 rounded-xl">
        <Link to="/courses">সব কোর্স দেখুন</Link>
      </Button>
    </div>
  ),
  component: CourseDetail,
});

const LEVEL_LABEL: Record<string, string> = {
  beginner: "শুরুর স্তর",
  intermediate: "মাঝারি স্তর",
  advanced: "অ্যাডভান্সড",
};

function CourseDetail() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(courseQuery(slug));
  const { course, sections, instructor } = data;
  const { user } = useAuth();
  const navigate = useNavigate();
  const enrollFn = useServerFn(enrollFree);
  const statusFn = useServerFn(getEnrollmentStatus);
  const addToCart = useCart((s) => s.add);
  const cartHas = useCart((s) => s.has);
  const [enrolling, setEnrolling] = useState(false);

  const { data: status, refetch: refetchStatus } = useQuery({
    queryKey: ["enrollment-status", slug, user?.id ?? "anon"],
    queryFn: () => statusFn({ data: { slug } }),
    enabled: !!course,
  });

  if (!course) return null;

  const totalLessons = sections.reduce((acc, s) => acc + s.lessons.length, 0);
  const currency = course.currency === "BDT" ? "৳" : course.currency;
  const effective = Number(course.sale_price ?? course.price);
  const hasDiscount = course.sale_price != null && Number(course.sale_price) < Number(course.price);
  const isFree = effective <= 0;
  const isEnrolled = !!status?.enrolled;
  const inCart = cartHas(course.id);

  const handlePrimaryCta = async () => {
    if (isEnrolled) {
      navigate({ to: "/dashboard/courses/$slug", params: { slug } });
      return;
    }
    if (!user) {
      navigate({
        to: "/auth/login",
        search: { redirect: `/courses/${slug}` },
      });
      return;
    }
    if (isFree) {
      setEnrolling(true);
      try {
        await enrollFn({ data: { slug } });
        toast.success("এনরোল হয়েছেন! 🎉");
        await refetchStatus();
        navigate({ to: "/dashboard/courses/$slug", params: { slug } });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "এনরোল ব্যর্থ");
      } finally {
        setEnrolling(false);
      }
      return;
    }
    // Paid: add to cart and go to cart
    addToCart({
      courseId: course.id,
      slug: course.slug,
      title: course.title,
      thumbnail_url: course.thumbnail_url,
      price: Number(course.price),
      sale_price: course.sale_price != null ? Number(course.sale_price) : null,
      currency: course.currency,
    });
    toast.success("কার্টে যোগ করা হয়েছে");
    navigate({ to: "/cart" });
  };

  const primaryLabel = isEnrolled
    ? "কোর্সে যান"
    : isFree
      ? enrolling
        ? "এনরোল হচ্ছে..."
        : "ফ্রি এনরোল করুন"
      : inCart
        ? "কার্টে যান"
        : "কার্টে যোগ করুন";

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr] md:px-8 md:py-16">
          <div>
            <Badge variant="outline" className="mb-4 rounded-full text-xs">
              {LEVEL_LABEL[course.level] ?? course.level}
            </Badge>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
              {course.title}
            </h1>
            {course.subtitle ? (
              <p className="mt-4 text-lg text-muted-foreground">{course.subtitle}</p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-5 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {toBnNumber(Math.round(course.duration_minutes / 60))} ঘণ্টা
              </span>
              <span className="flex items-center gap-2">
                <PlayCircle className="h-4 w-4" />
                {toBnNumber(totalLessons)} টি লেসন
              </span>
              <span className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                বাংলা
              </span>
            </div>
          </div>

          <Card className="rounded-2xl border-border shadow-none">
            {course.thumbnail_url ? (
              <div className="aspect-[16/10] w-full overflow-hidden rounded-t-2xl bg-muted">
                <img src={course.thumbnail_url} alt={course.title} className="h-full w-full object-cover" />
              </div>
            ) : null}
            <CardContent className="space-y-4 p-6">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold">
                  {currency}
                  {toBnNumber(Number(effective).toLocaleString("en-US"))}
                </span>
                {hasDiscount ? (
                  <span className="text-base text-muted-foreground line-through">
                    {currency}
                    {toBnNumber(Number(course.price).toLocaleString("en-US"))}
                  </span>
                ) : null}
              </div>
              <Button
                size="lg"
                className="w-full rounded-xl"
                onClick={handlePrimaryCta}
                disabled={enrolling}
              >
                {!isEnrolled && !isFree ? <ShoppingCart className="mr-2 h-4 w-4" /> : null}
                {primaryLabel}
              </Button>
              {!isEnrolled && !isFree ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full rounded-xl"
                  onClick={() => {
                    addToCart({
                      courseId: course.id,
                      slug: course.slug,
                      title: course.title,
                      thumbnail_url: course.thumbnail_url,
                      price: Number(course.price),
                      sale_price: course.sale_price != null ? Number(course.sale_price) : null,
                      currency: course.currency,
                    });
                    if (!user) {
                      navigate({
                        to: "/auth/login",
                        search: { redirect: "/checkout" },
                      });
                      return;
                    }
                    navigate({ to: "/checkout" });
                  }}
                >
                  সরাসরি কিনুন
                </Button>
              ) : null}
              <ul className="space-y-2 pt-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Award className="h-4 w-4" /> সম্পূর্ণ সার্টিফিকেট
                </li>
                <li className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> আজীবন অ্যাক্সেস
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Body */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr] md:px-8">
        <div className="space-y-10">
          {course.description ? (
            <div>
              <h2 className="font-display text-2xl font-semibold">কোর্স পরিচিতি</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">
                {course.description}
              </p>
            </div>
          ) : null}

          <div>
            <h2 className="font-display text-2xl font-semibold">কোর্সের বিষয়বস্তু</h2>
            <div className="mt-4 divide-y divide-border rounded-2xl border border-border">
              {sections.map((s, i) => (
                <div key={s.id} className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold">
                      {toBnNumber(i + 1)}. {s.title}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {toBnNumber(s.lessons.length)} টি লেসন
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {s.lessons.map((l) => (
                      <li
                        key={l.id}
                        className="flex items-center justify-between gap-3 text-sm text-muted-foreground"
                      >
                        <span className="flex items-center gap-2">
                          <PlayCircle className="h-4 w-4" />
                          {l.title}
                          {l.is_free_preview ? (
                            <Badge variant="outline" className="ml-2 rounded-full text-[10px]">
                              ফ্রি
                            </Badge>
                          ) : null}
                        </span>
                        <span className="text-xs">
                          {toBnNumber(Math.max(1, Math.round(l.duration_seconds / 60)))} মিনিট
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside>
          {instructor ? (
            <Card className="rounded-2xl border-border shadow-none">
              <CardContent className="space-y-3 p-6">
                <h3 className="font-display text-lg font-semibold">ইনস্ট্রাক্টর</h3>
                <div className="flex items-center gap-3">
                  {instructor.avatar_url ? (
                    <img
                      src={instructor.avatar_url}
                      alt={instructor.display_name ?? "Instructor"}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-muted" />
                  )}
                  <div>
                    <p className="font-medium">{instructor.display_name ?? "শিক্ষক"}</p>
                  </div>
                </div>
                {instructor.bio ? (
                  <p className="text-sm text-muted-foreground">{instructor.bio}</p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </section>
    </div>
  );
}
