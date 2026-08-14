import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { useEffect, useRef } from 'react';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/components/error-boundary';

import HomePage from './pages/home';
import RfqFormPage from './pages/rfq-form';
import RfqSuccessPage from './pages/rfq-success';
import AdminDashboard from './pages/admin/dashboard';
import RfqListPage from './pages/admin/rfq-list';
import RfqDetailPage from './pages/admin/rfq-detail';
import ManufacturersPage from './pages/admin/manufacturers';
import ProductsPage from './pages/admin/products';
import InstallersPage from './pages/admin/installers';
import SuppliersPage from './pages/admin/suppliers';
import QuoteListPage from './pages/admin/quote-list';
import QuoteDetailPage from './pages/admin/quote-detail';
import ProjectListPage from './pages/admin/project-list';
import ProjectDetailPage from './pages/admin/project-detail';
import InstallerApplicationListPage from './pages/admin/installer-application-list';
import InstallerApplicationDetailPage from './pages/admin/installer-application-detail';
import InstallerRegisterPage from './pages/installer/register';
import InstallerPortalPage from './pages/installer/portal';
import CustomerPortalPage from './pages/portal';
import CommercialPortalPage from './pages/portal-commercial';
import KnowledgeCentrePage from './pages/knowledge/index';
import KnowledgeArticlePage from './pages/knowledge/article';
import ResidentialCalculatorPage from './pages/calculators/residential';
import CommercialCalculatorPage from './pages/calculators/commercial';
import IndustrialCalculatorPage from './pages/calculators/industrial';
import PrivacyPolicyPage from './pages/legal/privacy-policy';
import TermsOfServicePage from './pages/legal/terms-of-service';
import CookiePolicyPage from './pages/legal/cookie-policy';
import MarketDataPage from './pages/admin/market-data';
import BillingPage from './pages/admin/billing';
import NotFound from './pages/not-found';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  variables: {
    colorPrimary: "hsl(215, 100%, 17%)",
    colorForeground: "hsl(222, 47%, 11%)",
    colorMutedForeground: "hsl(215, 16%, 47%)",
    colorDanger: "hsl(0, 84%, 60%)",
    colorBackground: "hsl(0, 0%, 100%)",
    colorInput: "hsl(0, 0%, 100%)",
    colorInputForeground: "hsl(222, 47%, 11%)",
    colorNeutral: "hsl(214, 32%, 91%)",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    borderRadius: "0.25rem",
  },
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: window.location.origin + basePath + '/logo.svg',
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-xl w-[440px] max-w-full overflow-hidden border border-[hsl(214,32%,91%)] shadow-sm",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-bold tracking-tight text-[hsl(222,47%,11%)]",
    headerSubtitle: "text-[hsl(215,16%,47%)]",
    formFieldLabel: "text-sm font-semibold text-[hsl(222,47%,11%)]",
    socialButtonsBlockButtonText: "font-semibold",
    footerActionText: "text-[hsl(215,16%,47%)]",
    footerActionLink: "text-[hsl(215,100%,17%)] hover:text-[hsl(215,100%,17%)] font-semibold",
    dividerText: "text-[hsl(215,16%,47%)]",
  }
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted/30 px-4">
      <SignIn routing='path' path={basePath + '/sign-in'} signUpUrl={basePath + '/sign-up'} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted/30 px-4">
      <SignUp routing='path' path={basePath + '/sign-up'} signInUrl={basePath + '/sign-in'} />
    </div>
  );
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  const role = (user?.publicMetadata as Record<string, unknown>)?.role;
  if (role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-sm px-4">
          <p className="text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-muted-foreground text-sm">Your account does not have admin privileges.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function RoutedErrorBoundary({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function AppRouter() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={basePath + '/sign-in'}
      signUpUrl={basePath + '/sign-up'}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <RoutedErrorBoundary>
          <Switch>
            <Route path="/" component={HomePage} />
            {/* Quote request — two paths for same form */}
            <Route path="/rfq" component={RfqFormPage} />
            <Route path="/quote-request" component={RfqFormPage} />
            <Route path="/rfq/success" component={RfqSuccessPage} />

            {/* Installer public routes */}
            <Route path="/installer/register" component={InstallerRegisterPage} />
            <Route path="/installer/portal" component={InstallerPortalPage} />

            {/* Customer portals */}
            <Route path="/portal" component={CustomerPortalPage} />
            <Route path="/portal/commercial" component={CommercialPortalPage} />

            {/* Knowledge centre */}
            <Route path="/knowledge" component={KnowledgeCentrePage} />
            <Route path="/knowledge/:slug" component={KnowledgeArticlePage} />

            {/* Calculators */}
            <Route path="/calculators/residential" component={ResidentialCalculatorPage} />
            <Route path="/calculators/commercial" component={CommercialCalculatorPage} />
            <Route path="/calculators/industrial" component={IndustrialCalculatorPage} />

            {/* Legal */}
            <Route path="/privacy-policy" component={PrivacyPolicyPage} />
            <Route path="/terms-of-service" component={TermsOfServicePage} />
            <Route path="/cookie-policy" component={CookiePolicyPage} />

            <Route path='/sign-in/*?' component={SignInPage} />
            <Route path='/sign-up/*?' component={SignUpPage} />

            <Route path="/admin">
              <AdminGuard><AdminDashboard /></AdminGuard>
            </Route>
            <Route path="/admin/rfqs">
              <AdminGuard><RfqListPage /></AdminGuard>
            </Route>
            <Route path="/admin/rfqs/:id">
              <AdminGuard><RfqDetailPage /></AdminGuard>
            </Route>
            <Route path="/admin/manufacturers">
              <AdminGuard><ManufacturersPage /></AdminGuard>
            </Route>
            <Route path="/admin/products">
              <AdminGuard><ProductsPage /></AdminGuard>
            </Route>
            <Route path="/admin/installers">
              <AdminGuard><InstallersPage /></AdminGuard>
            </Route>
            <Route path="/admin/suppliers">
              <AdminGuard><SuppliersPage /></AdminGuard>
            </Route>
            <Route path="/admin/quotes">
              <AdminGuard><QuoteListPage /></AdminGuard>
            </Route>
            <Route path="/admin/quotes/:id">
              <AdminGuard><QuoteDetailPage /></AdminGuard>
            </Route>
            <Route path="/admin/projects">
              <AdminGuard><ProjectListPage /></AdminGuard>
            </Route>
            <Route path="/admin/projects/:id">
              <AdminGuard><ProjectDetailPage /></AdminGuard>
            </Route>
            <Route path="/admin/installer-applications">
              <AdminGuard><InstallerApplicationListPage /></AdminGuard>
            </Route>
            <Route path="/admin/installer-applications/:id">
              <AdminGuard><InstallerApplicationDetailPage /></AdminGuard>
            </Route>
            <Route path="/admin/billing">
              <AdminGuard><BillingPage /></AdminGuard>
            </Route>
            <Route path="/admin/market-data">
              <AdminGuard><MarketDataPage /></AdminGuard>
            </Route>

            <Route component={NotFound} />
          </Switch>
        </RoutedErrorBoundary>
        <Toaster />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <AppRouter />
      </WouterRouter>
    </TooltipProvider>
  );
}

export default App;