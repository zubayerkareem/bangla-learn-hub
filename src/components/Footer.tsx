import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-border bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-4 md:px-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-foreground bg-foreground font-display text-sm font-bold text-background">
              শ
            </span>
            <span className="font-display text-lg font-bold">{t("brand")}</span>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{t("footer.tagline")}</p>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider">
            {t("footer.quickLinks")}
          </h4>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/courses" className="hover:text-foreground">{t("nav.courses")}</Link></li>
            <li><Link to="/blog" className="hover:text-foreground">{t("nav.blog")}</Link></li>
            <li><Link to="/about" className="hover:text-foreground">{t("nav.about")}</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider">
            {t("footer.legal")}
          </h4>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/terms" className="hover:text-foreground">{t("footer.terms")}</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">{t("footer.privacy")}</Link></li>
            <li><Link to="/refund" className="hover:text-foreground">{t("footer.refund")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider">
            {t("footer.newsletter")}
          </h4>
          <p className="mt-4 text-sm text-muted-foreground">{t("footer.newsletterDesc")}</p>
          <form className="mt-4 flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <Input
              type="email"
              placeholder={t("footer.emailPlaceholder")}
              className="rounded-xl"
            />
            <Button type="submit" size="sm" className="rounded-xl whitespace-nowrap">
              {t("footer.subscribe")}
            </Button>
          </form>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-xs text-muted-foreground md:px-8">
          <span>© {year} {t("brand")}. {t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}
