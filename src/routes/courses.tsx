import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/courses")({
  head: () => ({
    meta: [
      { title: "কোর্স ক্যাটালগ — শিক্ষাপথ" },
      {
        name: "description",
        content: "বাংলা ভাষায় প্রিমিয়াম কোর্সসমূহ। প্রোগ্রামিং, ডিজাইন, ব্যবসা, ভাষা ও আরও।",
      },
      { property: "og:title", content: "কোর্স ক্যাটালগ — শিক্ষাপথ" },
      { property: "og:description", content: "বাংলায় শেখার সেরা কোর্সসমূহ একই জায়গায়।" },
    ],
    links: [{ rel: "canonical", href: "/courses" }],
  }),
  component: () => <Outlet />,
});
