import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  component: () => (
    <AdminCrudPage
      title="কোর্স ক্যাটেগরি"
      description="কোর্সের ক্যাটেগরি যোগ ও সম্পাদনা করুন।"
      table="categories"
      orderBy="sort_order"
      ascending={true}
      defaults={{ sort_order: 0 }}
      fields={[
        { key: "name", label: "নাম", required: true },
        { key: "slug", label: "Slug", required: true },
        { key: "description", label: "বিবরণ", type: "textarea" },
        { key: "sort_order", label: "ক্রম", type: "number" },
      ]}
      columns={[
        { key: "name", label: "নাম" },
        { key: "slug", label: "Slug" },
        { key: "sort_order", label: "ক্রম" },
      ]}
    />
  ),
});
