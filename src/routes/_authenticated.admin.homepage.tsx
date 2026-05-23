import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/homepage")({
  component: () => (
    <AdminCrudPage
      title="হোমপেজ সেকশন"
      description="হোমপেজের সেকশন কনফিগার করুন। Payload হলো JSON।"
      table="homepage_sections"
      orderBy="sort_order"
      ascending={true}
      defaults={{ payload: {}, sort_order: 0, is_active: true }}
      fields={[
        { key: "section_key", label: "সেকশন কী (hero/usps/stats/testimonials...)", required: true },
        { key: "title", label: "শিরোনাম" },
        { key: "sort_order", label: "ক্রম", type: "number" },
        { key: "is_active", label: "সক্রিয়", type: "boolean" },
        { key: "payload", label: "Payload (JSON)", type: "json", placeholder: '{"items": []}' },
      ]}
      columns={[
        { key: "section_key", label: "কী" },
        { key: "title", label: "শিরোনাম" },
        { key: "sort_order", label: "ক্রম" },
        { key: "is_active", label: "সক্রিয়", render: (r) => (r.is_active ? "✓" : "—") },
      ]}
    />
  ),
});
