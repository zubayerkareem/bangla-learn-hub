import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success("রিসেট লিংক পাঠানো হয়েছে");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-border bg-background p-8">
        <h1 className="font-display text-3xl font-bold">পাসওয়ার্ড রিসেট</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          আপনার ইমেইলে রিসেট লিংক পাঠানো হবে
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-sm">
            ইমেইল চেক করুন। লিংকে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন।
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">ইমেইল</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full rounded-xl" disabled={loading}>
              {loading ? "..." : "রিসেট লিংক পাঠান"}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/auth/login" className="font-medium text-foreground hover:underline">
            লগইনে ফিরে যান
          </Link>
        </p>
      </div>
    </div>
  );
}
