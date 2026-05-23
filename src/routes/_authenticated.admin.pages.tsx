import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/pages")({
  component: () => (
    <AdminCrudPage
      title="স্ট্যাটিক পেজ"
      description="About, Contact, Terms ইত্যাদি পেজ সম্পাদনা করুন।"
      table="pages"
      orderBy="updated_at"
      fields={[
        { key: "slug", label: "Slug (about/contact/terms/privacy/refund)", required: true },
        { key: "title", label: "শিরোনাম", required: true },
        { key: "content", label: "কন্টেন্ট (Markdown/HTML)", type: "textarea" },
        { key: "is_published", label: "প্রকাশিত", type: "boolean" },
      ]}
      columns={[
        { key: "slug", label: "Slug" },
        { key: "title", label: "শিরোনাম" },
        { key: "is_published", label: "প্রকাশিত", render: (r) => (r.is_published ? "✓" : "—") },
      ]}
    />
  ),
});
