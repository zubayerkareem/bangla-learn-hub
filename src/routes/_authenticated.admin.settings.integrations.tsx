import { createFileRoute } from "@tanstack/react-router";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

export const Route = createFileRoute("/_authenticated/admin/settings/integrations")({
  component: () => (
    <AdminSettingsForm
      title="ইন্টিগ্রেশন"
      description="অন্যান্য থার্ড-পার্টি API কী।"
      settingKey="integrations"
      fields={[
        { key: "zoom_api_key", label: "Zoom API Key", type: "password" },
        { key: "zoom_api_secret", label: "Zoom API Secret", type: "password" },
        { key: "youtube_api_key", label: "YouTube API Key", type: "password" },
        { key: "vimeo_access_token", label: "Vimeo Access Token", type: "password" },
        { key: "openai_api_key", label: "OpenAI API Key", type: "password" },
      ]}
    />
  ),
});
