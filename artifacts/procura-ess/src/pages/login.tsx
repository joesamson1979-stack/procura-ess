/**
 * Credential sign-in.
 *
 * Replaces the former third-party OIDC redirect. The form posts to
 * POST /api/auth/login, which mints the same `sid` session cookie the rest of
 * the application has always read, so nothing downstream of `req.user` knows
 * the difference.
 *
 * The demo credentials are printed on the page on purpose. Procura ESS is a
 * portfolio piece; a reviewer who has to email someone for a login does not
 * log in at all. The accounts carry seeded demo data and no real information.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, LogIn, ShieldCheck } from 'lucide-react';

import { PublicLayout } from '@/components/public-layout';
import { PageMeta } from '@/components/seo/page-meta';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { safeReturnTo } from '@/lib/return-to';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * The seeded demo personas, shown on the page and used by the one-click fill
 * buttons.
 *
 * These must stay in step with `scripts/seed-demo.ts`, which creates the
 * accounts, and with `e2e/tests/08-login.spec.ts`, which signs in as the admin
 * persona. There is deliberately one shared password: three different ones
 * would be three more things for a reviewer to get wrong.
 */
const DEMO_PASSWORD = 'procura-demo-2027';

const DEMO_LOGINS: ReadonlyArray<{ email: string; role: string; sees: string }> = [
  {
    email: 'admin@procuraess.fi',
    role: 'Administrator',
    sees: 'Full back office — RFQ pipeline, tenders, awards, suppliers, billing',
  },
  {
    email: 'installer@procuraess.fi',
    role: 'Installer',
    sees: 'Installer portal — tender invitations, quote submission',
  },
  {
    email: 'buyer@procuraess.fi',
    role: 'Buyer',
    sees: 'Customer portal — submitted RFQs and the quotes received',
  },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Where to land once signed in. Validated, because this comes off the URL.
  const [returnTo, setReturnTo] = useState(`${BASE}/`);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('returnTo');
    setReturnTo(safeReturnTo(raw, `${BASE}/`));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        // The server deliberately returns one message for every credential
        // failure, so an unknown address cannot be told from a wrong password.
        // Show exactly what it said rather than inventing wording here.
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? 'Sign-in failed. Please try again.');
        setSubmitting(false);
        return;
      }

      // A full navigation, not a router push: it drops every cached query and
      // mounted component still holding the signed-out state, so the
      // destination renders for the user who just signed in.
      window.location.href = returnTo;
    } catch {
      setError('Could not reach the server. Please try again in a moment.');
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <PageMeta
        title="Sign in · PROCURA-ESS"
        description="Sign in to the Procura ESS buyer, installer or administrator portal."
        noindex
      />

      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-md px-4">
          <div className="bg-card border border-border shadow-sm rounded-2xl p-8">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-5">
              <LogIn className="w-6 h-6 text-primary" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1">
              Sign in
            </h1>
            <p className="text-muted-foreground text-sm mb-6">
              Buyer, installer and administrator portals.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    autoFocus
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-sm text-destructive border border-destructive/40 bg-destructive/5 rounded-lg px-3 py-2"
                  >
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    'Sign in'
                  )}
                </Button>
              </div>
            </form>
          </div>

          {/* ── Demo credentials ──────────────────────────────────────── */}
          <div className="bg-card border border-border rounded-2xl p-6 mt-6">
            <div className="flex items-start gap-3 mb-4">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Demo accounts
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  This is a demonstration deployment with seeded data. Sign in with
                  any of the three personas below to explore its portal.
                </p>
              </div>
            </div>

            <ul className="space-y-3">
              {DEMO_LOGINS.map((persona) => (
                <li
                  key={persona.email}
                  className="border border-border rounded-xl px-3 py-2.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <code className="text-xs font-mono text-foreground break-all">
                      {persona.email}
                    </code>
                    <p className="text-xs font-medium text-foreground mt-1">
                      {persona.role}
                    </p>
                    <p className="text-xs text-muted-foreground">{persona.sees}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => {
                      setEmail(persona.email);
                      setPassword(DEMO_PASSWORD);
                      setError(null);
                    }}
                  >
                    Use
                  </Button>
                </li>
              ))}
            </ul>

            <p className="text-xs text-muted-foreground mt-4">
              All three use the password{' '}
              <code className="font-mono text-foreground">{DEMO_PASSWORD}</code>.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
