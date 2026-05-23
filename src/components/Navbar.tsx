import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LogOut, ShoppingCart, User } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/LanguageToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart.store";
import { supabase } from "@/integrations/supabase/client";

export function Navbar() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("লগআউট হয়েছে");
    navigate({ to: "/" });
  };

  const initial = (user?.user_metadata?.display_name || user?.email || "?")
    .charAt(0)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-foreground bg-foreground font-display text-sm font-bold text-background">
            শ
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            {t("brand")}
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <NavLink to="/">{t("nav.home")}</NavLink>
          <NavLink to="/courses">{t("nav.courses")}</NavLink>
          <NavLink to="/blog">{t("nav.blog")}</NavLink>
          <NavLink to="/about">{t("nav.about")}</NavLink>
          <NavLink to="/contact">{t("nav.contact")}</NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <CartButton />
          {loading ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border border-border">
                    <AvatarFallback className="bg-foreground text-background">
                      {initial}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link to="/dashboard" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {t("nav.dashboard")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/instructor/courses" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    ইনস্ট্রাক্টর
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-2">
                  <LogOut className="h-4 w-4" />
                  লগআউট
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth/login">{t("nav.login")}</Link>
              </Button>
              <Button asChild size="sm" className="rounded-xl">
                <Link to="/auth/signup">{t("nav.signup")}</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      activeProps={{ className: "text-foreground" }}
    >
      {children}
    </Link>
  );
}

function CartButton() {
  const count = useCart((s) => s.items.length);
  return (
    <Button asChild variant="ghost" size="icon" className="relative" aria-label="Cart">
      <Link to="/cart">
        <ShoppingCart className="h-5 w-5" />
        {count > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">
            {count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
