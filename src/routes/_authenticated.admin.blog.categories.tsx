import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/blog/categories")({
  component: () => (
    <AdminCrudPage
      title="ব্লগ ক্যাটেগরি"
      table="blog_categories"
      orderBy="name"
      ascending={true}
      fields={[
        { key: "name", label: "নাম", required: true },
        { key: "slug", label: "Slug", required: true },
      ]}
      columns={[
        { key: "name", label: "নাম" },
        { key: "slug", label: "Slug" },
      ]}
    />
  ),
});
