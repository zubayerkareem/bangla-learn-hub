import { createFileRoute } from "@tanstack/react-router";
import { StaticPage } from "@/components/StaticPage";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "আমাদের সম্পর্কে · শিক্ষাপথ" }] }),
  component: () => <StaticPage slug="about" fallbackTitle="আমাদের সম্পর্কে" fallbackBody="শিক্ষাপথ — বাংলায় শেখার সবচেয়ে বড় প্ল্যাটফর্ম।" />,
});
