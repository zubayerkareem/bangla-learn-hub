import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

const STORAGE_KEY = "lms-lang";

export function LanguageToggle() {
  const { i18n } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved && saved !== i18n.language) {
      void i18n.changeLanguage(saved);
    }
  }, [i18n]);

  const toggle = () => {
    const next = i18n.language === "bn" ? "en" : "bn";
    void i18n.changeLanguage(next);
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, next);
  };

  const label = mounted ? (i18n.language === "bn" ? "EN" : "বাংলা") : "EN";

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggle}
      className="rounded-full border-foreground/20 px-3 font-display text-xs tracking-wide"
      aria-label="Toggle language"
    >
      {label}
    </Button>
  );
}
