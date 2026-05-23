import { createFileRoute } from "@tanstack/react-router";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";

export const Route = createFileRoute("/_authenticated/admin/settings/payments")({
  component: () => (
    <AdminSettingsForm
      title="পেমেন্ট গেটওয়ে"
      description="uddoktapay / bKash / SSLCommerz কনফিগারেশন। মোড: sandbox বা live।"
      settingKey="payments"
      fields={[
        { key: "mode", label: "মোড (sandbox/live)", placeholder: "sandbox" },
        { key: "uddoktapay_api_url", label: "uddoktapay API URL", type: "url" },
        { key: "uddoktapay_api_key", label: "uddoktapay API Key", type: "password" },
        { key: "bkash_app_key", label: "bKash App Key", type: "password" },
        { key: "bkash_app_secret", label: "bKash App Secret", type: "password" },
        { key: "sslcommerz_store_id", label: "SSLCommerz Store ID" },
        { key: "sslcommerz_store_passwd", label: "SSLCommerz Store Password", type: "password" },
      ]}
    />
  ),
});
