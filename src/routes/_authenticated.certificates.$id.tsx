import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Award } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getCertificate } from "@/lib/certificates.functions";

export const Route = createFileRoute("/_authenticated/certificates/$id")({
  component: CertificateView,
});

function CertificateView() {
  const { id } = Route.useParams();
  const fetchOne = useServerFn(getCertificate);
  const { data, isLoading } = useQuery({
    queryKey: ["certificate", id],
    queryFn: () => fetchOne({ data: { id } }),
  });

  if (isLoading) return <div className="p-8 text-muted-foreground">লোড হচ্ছে…</div>;
  if (!data?.certificate) return <div className="p-8">পাওয়া যায়নি।</div>;

  const c = data.certificate;
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 md:px-8">
      <div className="flex justify-end print:hidden">
        <Button onClick={() => window.print()}>প্রিন্ট / সেভ PDF</Button>
      </div>

      <div className="relative overflow-hidden rounded-3xl border-4 border-double border-primary/50 bg-gradient-to-br from-background via-primary/5 to-background p-12 text-center shadow-xl">
        <Award className="mx-auto h-16 w-16 text-primary" />
        <p className="mt-4 text-xs uppercase tracking-[0.3em] text-muted-foreground">Certificate of Completion</p>
        <h1 className="font-display mt-6 text-4xl font-bold tracking-tight md:text-5xl">
          {data.recipient?.display_name ?? "Student"}
        </h1>
        <p className="mt-6 text-sm text-muted-foreground">has successfully completed the course</p>
        <h2 className="font-display mt-2 text-2xl font-semibold md:text-3xl">{data.course?.title ?? "—"}</h2>

        <div className="mt-12 flex items-end justify-between text-xs text-muted-foreground">
          <div className="text-left">
            <p className="font-semibold tracking-wider">{c.certificate_number}</p>
            <p>Certificate ID</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{new Date(c.issued_at).toLocaleDateString("en-GB")}</p>
            <p>Issued on</p>
          </div>
        </div>
      </div>
    </div>
  );
}
