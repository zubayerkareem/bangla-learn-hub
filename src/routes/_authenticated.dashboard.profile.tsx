import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { getMyProfile, updateMyProfile } from "@/lib/profile.functions";

const profileQuery = queryOptions({
  queryKey: ["my-profile"],
  queryFn: () => getMyProfile(),
});

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  head: () => ({ meta: [{ title: "প্রোফাইল — শিক্ষাপথ" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data } = useSuspenseQuery(profileQuery);
  const { user } = useAuth();
  const update = useServerFn(updateMyProfile);

  const [displayName, setDisplayName] = useState(data.profile.display_name ?? "");
  const [bio, setBio] = useState(data.profile.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(data.profile.avatar_url ?? "");
  const [locale, setLocale] = useState<"bn" | "en">(
    (data.profile.locale as "bn" | "en") ?? "bn",
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(data.profile.display_name ?? "");
    setBio(data.profile.bio ?? "");
    setAvatarUrl(data.profile.avatar_url ?? "");
    setLocale((data.profile.locale as "bn" | "en") ?? "bn");
  }, [data.profile]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await update({
        data: {
          display_name: displayName.trim() || null,
          bio: bio.trim() || null,
          avatar_url: avatarUrl.trim() || null,
          locale,
        },
      });
      toast.success("প্রোফাইল আপডেট হয়েছে");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  const initial = (displayName || user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">প্রোফাইল</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          আপনার তথ্য এবং পছন্দ আপডেট করুন
        </p>
      </div>

      <Card className="rounded-2xl border-border shadow-none">
        <CardContent className="p-6">
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border border-border">
                {avatarUrl ? <AvatarImage src={avatarUrl} alt={displayName} /> : null}
                <AvatarFallback className="bg-foreground text-background text-lg">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label htmlFor="avatar">অবতার URL</Label>
                <Input
                  id="avatar"
                  type="url"
                  placeholder="https://..."
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">ইমেইল</Label>
              <Input id="email" value={user?.email ?? ""} disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">নাম</Label>
              <Input
                id="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">পরিচিতি</Label>
              <Textarea
                id="bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="নিজের সম্পর্কে কিছু লিখুন..."
              />
            </div>

            <div className="space-y-2">
              <Label>ভাষা</Label>
              <div className="flex gap-2">
                {(["bn", "en"] as const).map((l) => (
                  <button
                    type="button"
                    key={l}
                    onClick={() => setLocale(l)}
                    className={`rounded-xl border px-4 py-2 text-sm transition-colors ${
                      locale === l
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {l === "bn" ? "বাংলা" : "English"}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" className="rounded-xl" disabled={saving}>
              {saving ? "..." : "সংরক্ষণ করুন"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
