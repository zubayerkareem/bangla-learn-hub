import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/comments")({
  component: () => (
    <AdminCrudPage
      title="কমেন্ট মডারেশন"
      description="কমেন্ট দেখুন ও স্ট্যাটাস পরিবর্তন করুন।"
      table="comments"
      orderBy="created_at"
      ascending={false}
      fields={[
        { key: "body", label: "কন্টেন্ট", type: "textarea", required: true },
        { key: "status", label: "স্ট্যাটাস (visible/hidden/removed)", required: true },
      ]}
      columns={[
        { key: "body", label: "কন্টেন্ট" },
        { key: "entity_type", label: "টাইপ" },
        { key: "status", label: "স্ট্যাটাস" },
        { key: "created_at", label: "তারিখ", render: (r) => new Date(r.created_at).toLocaleDateString("bn-BD") },
      ]}
    />
  ),
});
