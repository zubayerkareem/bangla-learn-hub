import { createFileRoute } from "@tanstack/react-router";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

export const Route = createFileRoute("/_authenticated/admin/settings/pixels")({
  component: () => (
    <AdminSettingsForm
      title="অ্যানালিটিক্স পিক্সেল"
      description="GA4, Facebook, TikTok, GTM ID যোগ করুন।"
      settingKey="pixels"
      isPublic
      fields={[
        { key: "ga4_id", label: "Google Analytics 4 ID" },
        { key: "gtm_id", label: "Google Tag Manager ID" },
        { key: "fb_pixel_id", label: "Facebook Pixel ID" },
        { key: "tiktok_pixel_id", label: "TikTok Pixel ID" },
      ]}
    />
  ),
});
