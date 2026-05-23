import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/moderator/comments")({
  component: () => (
    <AdminCrudPage
      title="কমেন্ট মডারেশন"
      table="comments"
      orderBy="created_at"
      fields={[
        { key: "body", label: "কন্টেন্ট", type: "textarea", required: true },
        { key: "status", label: "স্ট্যাটাস (visible/hidden/removed)", required: true },
      ]}
      columns={[
        { key: "body", label: "কন্টেন্ট" },
        { key: "status", label: "স্ট্যাটাস" },
      ]}
    />
  ),
});
