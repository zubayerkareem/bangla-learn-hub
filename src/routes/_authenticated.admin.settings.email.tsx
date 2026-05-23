import { createFileRoute } from "@tanstack/react-router";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

export const Route = createFileRoute("/_authenticated/admin/settings/email")({
  component: () => (
    <AdminSettingsForm
      title="ইমেইল (SMTP)"
      description="ট্রানজ্যাকশনাল ইমেইল কনফিগারেশন।"
      settingKey="email"
      fields={[
        { key: "smtp_host", label: "SMTP Host" },
        { key: "smtp_port", label: "SMTP Port", type: "number" },
        { key: "smtp_user", label: "SMTP User" },
        { key: "smtp_password", label: "SMTP Password", type: "password" },
        { key: "from_email", label: "From Email" },
        { key: "from_name", label: "From Name" },
      ]}
    />
  ),
});
