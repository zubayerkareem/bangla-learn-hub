import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface PlaceholderPageProps {
  title: string;
  phase: number;
  description?: string;
}

export function PlaceholderPage({ title, phase, description }: PlaceholderPageProps) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center px-4 py-20 md:px-8">
      <Card className="w-full rounded-2xl border-border shadow-none">
        <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
          <Badge variant="outline" className="rounded-full border-foreground/30 px-3 py-1 text-xs font-medium">
            {t("common.phase")} {phase} · {t("common.comingSoon")}
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="max-w-md text-sm text-muted-foreground">{description}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
