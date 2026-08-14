import { useEffect } from 'react';
import { Switch, Route, useLocation, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/components/error-boundary';
import { useAuth } from '@workspace/replit-auth-web';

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
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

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

function AppRouter() {
  return (
    <QueryClientProvider client={queryClient}>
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
