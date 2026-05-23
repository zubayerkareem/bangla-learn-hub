import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toBnNumber } from "@/lib/bn-number";

interface CourseCardProps {
  slug: string;
  title: string;
  subtitle?: string | null;
  thumbnail_url?: string | null;
  price: number | string;
  sale_price?: number | string | null;
  currency?: string;
  level?: string | null;
}

const LEVEL_LABEL: Record<string, string> = {
  beginner: "শুরুর স্তর",
  intermediate: "মাঝারি স্তর",
  advanced: "অ্যাডভান্সড",
};

export function CourseCard({
  slug,
  title,
  subtitle,
  thumbnail_url,
  price,
  sale_price,
  currency = "BDT",
  level,
}: CourseCardProps) {
  const effective = sale_price ?? price;
  const hasDiscount = sale_price != null && Number(sale_price) < Number(price);
  const currencyLabel = currency === "BDT" ? "৳" : currency;

  return (
    <Link
      to="/courses/$slug"
      params={{ slug }}
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
    >
      <Card className="relative overflow-hidden rounded-2xl border-border bg-card shadow-none h-full flex flex-col transition-all duration-300 group-hover:border-foreground/40 group-hover:shadow-[0_18px_40px_-20px_hsl(var(--foreground)/0.25)] group-hover:-translate-y-1">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          {thumbnail_url ? (
            <img
              src={thumbnail_url}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : null}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>
        <CardContent className="flex flex-1 flex-col gap-3 p-5">
          {level ? (
            <Badge variant="outline" className="w-fit rounded-full text-[10px] uppercase tracking-wider">
              {LEVEL_LABEL[level] ?? level}
            </Badge>
          ) : null}
          <h3 className="font-display text-lg font-semibold leading-snug line-clamp-2 transition-colors group-hover:text-primary">
            {title}
          </h3>
          {subtitle ? <p className="text-sm text-muted-foreground line-clamp-2">{subtitle}</p> : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold">
                {currencyLabel}
                {toBnNumber(Number(effective).toLocaleString("en-US"))}
              </span>
              {hasDiscount ? (
                <span className="text-sm text-muted-foreground line-through">
                  {currencyLabel}
                  {toBnNumber(Number(price).toLocaleString("en-US"))}
                </span>
              ) : null}
            </div>
            <Button
              asChild={false}
              type="button"
              size="sm"
              variant="outline"
              tabIndex={-1}
              className="group/btn rounded-full gap-1.5 border-foreground/20 transition-all hover:bg-foreground hover:text-background hover:border-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                বিস্তারিত
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
