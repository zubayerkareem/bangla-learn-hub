import { createFileRoute } from "@tanstack/react-router";
import { AdminCrudPage } from "@/components/admin/AdminCrudPage";

export const Route = createFileRoute("/_authenticated/admin/blog")({
  component: () => (
    <AdminCrudPage
      title="ব্লগ পোস্ট"
      description="পোস্ট তৈরি ও সম্পাদনা করুন।"
      table="blog_posts"
      orderBy="created_at"
      ascending={false}
      fields={[
        { key: "title", label: "শিরোনাম", required: true },
        { key: "slug", label: "Slug", required: true },
        { key: "excerpt", label: "এক্সার্প্ট", type: "textarea" },
        { key: "content", label: "কন্টেন্ট", type: "textarea" },
        { key: "cover_image_url", label: "কভার ইমেজ URL", type: "url" },
        { key: "status", label: "স্ট্যাটাস (draft/published)", placeholder: "draft" },
        { key: "published_at", label: "প্রকাশের সময়", type: "datetime" },
      ]}
      columns={[
        { key: "title", label: "শিরোনাম" },
        { key: "slug", label: "Slug" },
        { key: "status", label: "স্ট্যাটাস" },
      ]}
    />
  ),
});
