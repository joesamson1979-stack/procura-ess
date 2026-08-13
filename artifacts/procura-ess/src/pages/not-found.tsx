import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-b from-muted/30 to-background px-4">
      <div className="text-center max-w-md">
        <p className="text-8xl font-bold text-primary/20 select-none mb-2">404</p>
        <h1 className="text-2xl font-bold text-foreground mb-3">Page not found</h1>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          The page you're looking for doesn't exist or may have been moved.
          Check the URL, or return to the homepage to continue.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <Home className="w-4 h-4 mr-2" />
              Go to Homepage
            </Link>
          </Button>
          <Button variant="outline" onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
        <p className="mt-10 text-xs text-muted-foreground">
          Need help?{" "}
          <a
            href="mailto:hello@procuraess.fi"
            className="underline underline-offset-2 hover:text-foreground transition-colors"
          >
            Contact us
          </a>
        </p>
      </div>
    </div>
  );
}
