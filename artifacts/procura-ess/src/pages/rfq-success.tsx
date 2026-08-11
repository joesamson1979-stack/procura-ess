import { Link, useLocation } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

export default function RfqSuccessPage() {
  const [rfqNumber, setRfqNumber] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRfqNumber(params.get("rfqNumber"));
  }, []);

  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] flex items-center justify-center py-12">
        <div className="container mx-auto max-w-lg px-4 text-center">
          <div className="bg-card border border-border shadow-md rounded-2xl p-10 md:p-14">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-primary" />
            </div>
            
            <h1 className="text-3xl font-bold tracking-tight text-foreground mb-4">Request Submitted</h1>
            
            <p className="text-muted-foreground leading-relaxed mb-8 text-lg">
              Thank you for your inquiry. Our sourcing team has received your request and will review the specifications shortly.
            </p>

            {rfqNumber && (
              <div className="bg-muted p-6 rounded-lg mb-8 border border-border/50">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Your Reference Number</p>
                <p className="text-2xl font-mono font-bold text-foreground tracking-tight">{rfqNumber}</p>
              </div>
            )}

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground mb-8">
                We will contact you via email or phone within 1-2 business days with preliminary pricing and availability.
              </p>
              
              <Button asChild size="lg" className="w-full h-12">
                <Link href="/">
                  Return to Homepage
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full h-12">
                <Link href="/rfq">
                  Submit Another Request
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}