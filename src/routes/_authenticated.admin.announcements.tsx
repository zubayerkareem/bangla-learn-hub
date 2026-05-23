import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  component: () => (
    <AdminCrudPage
      title="ঘোষণা"
      description="প্ল্যাটফর্ম-ব্যাপী ঘোষণা পরিচালনা করুন।"
      table="announcements"
      orderBy="starts_at"
      ascending={false}
      defaults={{ is_active: true, audience: "all" }}
      fields={[
        { key: "title", label: "শিরোনাম", required: true },
        { key: "body", label: "কন্টেন্ট", type: "textarea", required: true },
        { key: "audience", label: "অডিয়েন্স (all/students/instructors)" },
        { key: "starts_at", label: "শুরু", type: "datetime" },
        { key: "ends_at", label: "শেষ", type: "datetime" },
        { key: "is_active", label: "সক্রিয়", type: "boolean" },
      ]}
      columns={[
        { key: "title", label: "শিরোনাম" },
        { key: "audience", label: "অডিয়েন্স" },
        { key: "is_active", label: "সক্রিয়", render: (r) => (r.is_active ? "✓" : "—") },
      ]}
    />
  ),
});
