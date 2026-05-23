import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase parses the URL hash automatically when the client loads.
    // Once a session is present, send the user to the dashboard.
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        navigate({ to: "/dashboard" });
      } else {
        navigate({ to: "/auth/login" });
      }
    };
    // small delay so the hash-based session has time to hydrate
    const t = setTimeout(check, 300);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <p className="text-sm text-muted-foreground">প্রবেশ করানো হচ্ছে...</p>
    </div>
  );
}
