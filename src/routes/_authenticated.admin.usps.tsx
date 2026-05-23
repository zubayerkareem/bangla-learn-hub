import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/usps")({
  component: () => (
    <AdminCrudPage
      title="USP / বৈশিষ্ট্য"
      table="usps"
      orderBy="sort_order"
      ascending={true}
      defaults={{ is_active: true, sort_order: 0 }}
      fields={[
        { key: "title", label: "শিরোনাম", required: true },
        { key: "description", label: "বিবরণ", type: "textarea" },
        { key: "icon", label: "আইকন (lucide name)" },
        { key: "sort_order", label: "ক্রম", type: "number" },
        { key: "is_active", label: "সক্রিয়", type: "boolean" },
      ]}
      columns={[
        { key: "title", label: "শিরোনাম" },
        { key: "icon", label: "আইকন" },
        { key: "is_active", label: "সক্রিয়", render: (r) => (r.is_active ? "✓" : "—") },
      ]}
    />
  ),
});
