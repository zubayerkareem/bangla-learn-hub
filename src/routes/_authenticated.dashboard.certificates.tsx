import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Award, Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { claimCertificate, listMyCertificates } from "@/lib/certificates.functions";

export const Route = createFileRoute("/_authenticated/dashboard/certificates")({
  component: CertificatesPage,
});

function CertificatesPage() {
  const qc = useQueryClient();
  const fetchList = useServerFn(listMyCertificates);
  const claim = useServerFn(claimCertificate);

  const { data, isLoading } = useQuery({
    queryKey: ["my-certificates"],
    queryFn: () => fetchList(),
  });

  const claimMut = useMutation({
    mutationFn: (courseId: string) => claim({ data: { courseId } }),
    onSuccess: () => {
      toast.success("সার্টিফিকেট ইস্যু করা হয়েছে");
      qc.invalidateQueries({ queryKey: ["my-certificates"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (isLoading) return <div className="p-8 text-muted-foreground">লোড হচ্ছে…</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 md:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">সার্টিফিকেট</h1>
        <p className="text-sm text-muted-foreground">আপনার অর্জিত সার্টিফিকেটসমূহ এখানে।</p>
      </div>

      {data?.claimable?.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold">দাবি করার জন্য প্রস্তুত</h2>
          {data.claimable.map((c) => (
            <Card key={c.id} className="rounded-2xl border-primary/40 bg-primary/5">
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-xs text-muted-foreground">কোর্স সম্পন্ন হয়েছে</p>
                  <h3 className="font-display text-lg font-semibold">{c.title}</h3>
                </div>
                <Button onClick={() => claimMut.mutate(c.id)} disabled={claimMut.isPending}>
                  <Award className="mr-2 h-4 w-4" /> দাবি করুন
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">আপনার সার্টিফিকেট</h2>
        {!data?.certificates.length ? (
          <Card className="rounded-2xl">
            <CardContent className="py-16 text-center text-muted-foreground">
              এখনো কোনো সার্টিফিকেট পাননি। কোর্স সম্পন্ন করে সার্টিফিকেট অর্জন করুন।
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.certificates.map((c) => (
              <Card key={c.id} className="overflow-hidden rounded-2xl">
                <div className="bg-gradient-to-br from-primary/20 via-primary/10 to-background p-6">
                  <Award className="h-10 w-10 text-primary" />
                </div>
                <CardContent className="space-y-2 p-5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">{c.certificate_number}</p>
                  <h3 className="font-display text-lg font-semibold">{c.course?.title ?? "—"}</h3>
                  <p className="text-xs text-muted-foreground">
                    ইস্যু: {new Date(c.issued_at).toLocaleDateString("bn-BD")}
                  </p>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link to="/certificates/$id" params={{ id: c.id }}>
                      <Download className="mr-2 h-4 w-4" /> দেখুন
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
