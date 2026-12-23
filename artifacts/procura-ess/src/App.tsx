import { useEffect, useRef } from 'react';
import { Switch, Route, useLocation, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/components/error-boundary';
import { useAuth, setAuthBasePath, setAuthLocalePrefixes } from '@workspace/auth-web';

// i18n must be initialised before any component that calls useTranslation()
import '@/lib/i18n';
import { LocaleProvider } from '@/lib/locale-context';
import { LOCALES, DEFAULT_LOCALE, type Locale } from '@/lib/locale';

// Analytics — initialise consent-mode defaults before first render
import { initAnalytics, trackPageView } from '@/lib/analytics';
import { AnalyticsProvider } from '@/lib/analytics-context';
initAnalytics(); // sets Consent Mode v2 defaults; restores persisted preference

import HomePage from './pages/home';
import LoginPage from './pages/login';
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
import FeasibilityReportPage from './pages/feasibility/report';
import PrivacyPolicyPage from './pages/legal/privacy-policy';
import TermsOfServicePage from './pages/legal/terms-of-service';
import CookiePolicyPage from './pages/legal/cookie-policy';
import MarketDataPage from './pages/admin/market-data';
import BillingPage from './pages/admin/billing';
import StripeConfigPage from './pages/admin/stripe-config';
import PaymentsPage from './pages/admin/payments';
import DisputesPage from './pages/admin/disputes';
import CheckoutPage from './pages/checkout';
import PaymentSuccessPage from './pages/payment-success';
import PaymentCancelPage from './pages/payment-cancel';
import ProfessionalResourcesPage from './pages/professional-resources';
import ProfessionalResourceDetailPage from './pages/professional-resource-detail';
import EditorialWorkspacePage from './pages/admin/editorial';
import NotFound from './pages/not-found';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

// useAuth() navigates to the login page and to the app root on sign-out. It is
// router-agnostic and cannot read Vite's base or the locale sub-router it was
// called from, so it is told both once, here. The locale prefixes keep a
// visitor on /fi/… on the Finnish login page instead of the English one.
setAuthBasePath(basePath);
setAuthLocalePrefixes(LOCALES.filter((locale) => locale !== DEFAULT_LOCALE));

/**
 * Guards admin routes: redirects unauthenticated users to login,
 * shows "Access Denied" for authenticated non-admin users.
 */
function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, isAdmin, login } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      login();
    }
  }, [isLoading, isAuthenticated, login]);

  if (isLoading || !isAuthenticated) {
    return null; // silent while redirecting / loading
  }

  if (!isAdmin) {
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

/**
 * Fires a GA4 page_view on every SPA navigation.
 * Skips the initial render — the initial page_view is handled by
 * initAnalytics() (returning visitor) or grantAnalytics() (new accept).
 * Uses window.location.pathname so locale-prefixed routes (/fi/...) are
 * reported correctly even though wouter strips the prefix internally.
 */
function usePageViewTracking() {
  const [location] = useLocation();
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) { isFirst.current = false; return; }
    const fullPath = typeof window !== 'undefined' ? window.location.pathname : location;
    trackPageView(fullPath);
  }, [location]);
}

/** All public + private routes. Locale context is injected by the parent. */
function AppRouter() {
  usePageViewTracking();
  return (
    <QueryClientProvider client={queryClient}>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={HomePage} />

          {/* Credential sign-in — replaces the former OIDC redirect */}
          <Route path="/login" component={LoginPage} />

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
          <Route path="/professional-resources" component={ProfessionalResourcesPage} />
          <Route path="/professional-resources/:kind/:slug" component={ProfessionalResourceDetailPage} />

          {/* Calculators */}
          <Route path="/calculators/residential" component={ResidentialCalculatorPage} />
          <Route path="/calculators/commercial" component={CommercialCalculatorPage} />
          <Route path="/calculators/industrial" component={IndustrialCalculatorPage} />

          {/* Feasibility */}
          <Route path="/feasibility/report" component={FeasibilityReportPage} />

          {/* Legal */}
          <Route path="/privacy-policy" component={PrivacyPolicyPage} />
          <Route path="/terms-of-service" component={TermsOfServicePage} />
          <Route path="/cookie-policy" component={CookiePolicyPage} />

          {/* Admin — all behind AdminGuard */}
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
          <Route path="/admin/stripe-config">
            <AdminGuard><StripeConfigPage /></AdminGuard>
          </Route>
          <Route path="/admin/payments/:id">
            <AdminGuard><PaymentsPage /></AdminGuard>
          </Route>
          <Route path="/admin/payments">
            <AdminGuard><PaymentsPage /></AdminGuard>
          </Route>
          <Route path="/admin/disputes/:id">
            <AdminGuard><DisputesPage /></AdminGuard>
          </Route>
          <Route path="/admin/disputes">
            <AdminGuard><DisputesPage /></AdminGuard>
          </Route>
          <Route path="/admin/editorial">
            <AdminGuard><EditorialWorkspacePage /></AdminGuard>
          </Route>

          <Route path="/checkout" component={CheckoutPage} />
          <Route path="/payment/success" component={PaymentSuccessPage} />
          <Route path="/payment/cancel" component={PaymentCancelPage} />

          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
      <Toaster />
    </QueryClientProvider>
  );
}

/** Wraps AppRouter with the given locale context. */
function AppWithLocale({ locale }: { locale: Locale }) {
  return (
    <LocaleProvider locale={locale}>
      <AppRouter />
    </LocaleProvider>
  );
}

function App() {
  return (
    <AnalyticsProvider>
    <TooltipProvider>
      {/*
        Outer router: bare base path ("" when served from the domain root, "/procura-ess" under the dev server).
        Locale sub-routers strip the locale prefix so inner routes see clean paths.
      */}
      <WouterRouter base={basePath}>
        <Switch>
          {/* Finnish */}
          <Route path="/fi/*">
            <WouterRouter base={`${basePath}/fi`}>
              <AppWithLocale locale="fi" />
            </WouterRouter>
          </Route>

          {/* Swedish */}
          <Route path="/sv/*">
            <WouterRouter base={`${basePath}/sv`}>
              <AppWithLocale locale="sv" />
            </WouterRouter>
          </Route>

          {/* Estonian */}
          <Route path="/et/*">
            <WouterRouter base={`${basePath}/et`}>
              <AppWithLocale locale="et" />
            </WouterRouter>
          </Route>

          {/* Danish */}
          <Route path="/da/*">
            <WouterRouter base={`${basePath}/da`}>
              <AppWithLocale locale="da" />
            </WouterRouter>
          </Route>

          {/* German */}
          <Route path="/de/*">
            <WouterRouter base={`${basePath}/de`}>
              <AppWithLocale locale="de" />
            </WouterRouter>
          </Route>

          {/* French */}
          <Route path="/fr/*">
            <WouterRouter base={`${basePath}/fr`}>
              <AppWithLocale locale="fr" />
            </WouterRouter>
          </Route>

          {/* Italian */}
          <Route path="/it/*">
            <WouterRouter base={`${basePath}/it`}>
              <AppWithLocale locale="it" />
            </WouterRouter>
          </Route>

          {/* Spanish */}
          <Route path="/es/*">
            <WouterRouter base={`${basePath}/es`}>
              <AppWithLocale locale="es" />
            </WouterRouter>
          </Route>

          {/* Polish */}
          <Route path="/pl/*">
            <WouterRouter base={`${basePath}/pl`}>
              <AppWithLocale locale="pl" />
            </WouterRouter>
          </Route>

          {/* Romanian */}
          <Route path="/ro/*">
            <WouterRouter base={`${basePath}/ro`}>
              <AppWithLocale locale="ro" />
            </WouterRouter>
          </Route>

          {/* Dutch */}
          <Route path="/nl/*">
            <WouterRouter base={`${basePath}/nl`}>
              <AppWithLocale locale="nl" />
            </WouterRouter>
          </Route>

          {/* Czech */}
          <Route path="/cs/*">
            <WouterRouter base={`${basePath}/cs`}>
              <AppWithLocale locale="cs" />
            </WouterRouter>
          </Route>

          {/* European Portuguese */}
          <Route path="/pt/*">
            <WouterRouter base={`${basePath}/pt`}>
              <AppWithLocale locale="pt" />
            </WouterRouter>
          </Route>

          {/* English — default, catches everything else */}
          <Route>
            <AppWithLocale locale="en" />
          </Route>
        </Switch>
      </WouterRouter>
    </TooltipProvider>
    </AnalyticsProvider>
  );
}

export default App;
