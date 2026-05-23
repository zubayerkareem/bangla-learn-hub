import { createFileRoute } from "@tanstack/react-router";
import { StaticPage } from "@/components/StaticPage";

export const Route = createFileRoute("/refund")({
  head: () => ({ meta: [{ title: "রিফান্ড নীতি · শিক্ষাপথ" }] }),
  component: () => <StaticPage slug="refund" fallbackTitle="রিফান্ড নীতি" />,
});
