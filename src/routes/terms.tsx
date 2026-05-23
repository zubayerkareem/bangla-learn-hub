import { createFileRoute } from "@tanstack/react-router";
import { StaticPage } from "@/components/StaticPage";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "ব্যবহারের শর্তাবলি · শিক্ষাপথ" }] }),
  component: () => <StaticPage slug="terms" fallbackTitle="ব্যবহারের শর্তাবলি" />,
});
