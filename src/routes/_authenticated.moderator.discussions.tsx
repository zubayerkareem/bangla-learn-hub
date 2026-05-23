import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/moderator/discussions")({
  component: () => (
    <AdminCrudPage
      title="আলোচনা মডারেশন"
      table="discussions"
      orderBy="created_at"
      fields={[
        { key: "title", label: "শিরোনাম", required: true },
        { key: "body", label: "কন্টেন্ট", type: "textarea", required: true },
        { key: "is_pinned", label: "পিনড", type: "boolean" },
      ]}
      columns={[
        { key: "title", label: "শিরোনাম" },
        { key: "is_pinned", label: "পিনড", render: (r) => (r.is_pinned ? "📌" : "") },
      ]}
    />
  ),
});
