import { createFileRoute } from "@tanstack/react-router";
import { StaticPage } from "@/components/StaticPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "গোপনীয়তা নীতি · শিক্ষাপথ" }] }),
  component: () => <StaticPage slug="privacy" fallbackTitle="গোপনীয়তা নীতি" fallbackBody="আমরা আপনার গোপনীয়তা সুরক্ষিত রাখি।" />,
});
