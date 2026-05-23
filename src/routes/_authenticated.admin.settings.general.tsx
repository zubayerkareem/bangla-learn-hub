import { createFileRoute } from "@tanstack/react-router";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

export const Route = createFileRoute("/_authenticated/admin/settings/general")({
  component: () => (
    <AdminSettingsForm
      title="সাধারণ সেটিংস"
      description="সাইটের নাম, লোগো ও ফুটার।"
      settingKey="general"
      isPublic
      fields={[
        { key: "site_name_bn", label: "সাইটের নাম (বাংলা)" },
        { key: "site_name_en", label: "সাইটের নাম (English)" },
        { key: "logo_url", label: "লোগো URL", type: "url" },
        { key: "favicon_url", label: "ফেভিকন URL", type: "url" },
        { key: "footer_text_bn", label: "ফুটার টেক্সট (বাংলা)" },
        { key: "contact_email", label: "যোগাযোগ ইমেইল" },
        { key: "social_facebook", label: "Facebook URL", type: "url" },
        { key: "social_youtube", label: "YouTube URL", type: "url" },
      ]}
    />
  ),
});
