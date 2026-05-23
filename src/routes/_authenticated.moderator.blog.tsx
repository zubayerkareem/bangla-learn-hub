import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/moderator/blog")({
  component: () => (
    <AdminCrudPage
      title="ব্লগ পোস্ট"
      table="blog_posts"
      orderBy="created_at"
      fields={[
        { key: "title", label: "শিরোনাম", required: true },
        { key: "slug", label: "Slug", required: true },
        { key: "excerpt", label: "এক্সার্প্ট", type: "textarea" },
        { key: "content", label: "কন্টেন্ট", type: "textarea" },
        { key: "status", label: "স্ট্যাটাস (draft/published)" },
        { key: "cover_image_url", label: "কভার URL", type: "url" },
      ]}
      columns={[
        { key: "title", label: "শিরোনাম" },
        { key: "status", label: "স্ট্যাটাস" },
      ]}
    />
  ),
});
