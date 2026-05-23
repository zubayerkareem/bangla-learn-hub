import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/testimonials")({
  component: () => (
    <AdminCrudPage
      title="টেস্টিমোনিয়াল"
      table="testimonials"
      orderBy="sort_order"
      ascending={true}
      defaults={{ rating: 5, is_visible: true, sort_order: 0 }}
      fields={[
        { key: "author_name", label: "নাম", required: true },
        { key: "author_role", label: "পদ/পরিচয়" },
        { key: "body", label: "মন্তব্য", type: "textarea", required: true },
        { key: "avatar_url", label: "ছবি URL", type: "url" },
        { key: "rating", label: "রেটিং (১-৫)", type: "number" },
        { key: "sort_order", label: "ক্রম", type: "number" },
        { key: "is_visible", label: "দৃশ্যমান", type: "boolean" },
        { key: "is_featured", label: "ফিচার্ড", type: "boolean" },
      ]}
      columns={[
        { key: "author_name", label: "নাম" },
        { key: "rating", label: "রেটিং" },
        { key: "is_visible", label: "দৃশ্যমান", render: (r) => (r.is_visible ? "✓" : "—") },
      ]}
    />
  ),
});
