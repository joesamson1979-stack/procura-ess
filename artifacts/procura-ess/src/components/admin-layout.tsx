import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  LogOut, LayoutDashboard, FileText, Factory, Box,
  Users, FolderKanban, ClipboardList, Building2, Truck, DatabaseZap, Euro,
  CreditCard, ShieldAlert,
  BookOpenCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProcuraLogo } from "@/components/procura-logo";

const PROCUREMENT_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/installer-applications", label: "Applications", icon: ClipboardList },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/rfqs", label: "Enquiries / RFQs", icon: FileText },
];

const CATALOGUE_ITEMS = [
  { href: "/admin/manufacturers", label: "Manufacturers", icon: Factory },
  { href: "/admin/products", label: "Products", icon: Box },
];

const SUPPLY_CHAIN_ITEMS = [
  { href: "/admin/installers", label: "Installers (Legacy)", icon: Building2 },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck },
];

const SETTINGS_ITEMS = [
  { href: "/admin/market-data",   label: "Market Data",     icon: DatabaseZap },
  { href: "/admin/billing",       label: "Billing",         icon: Euro },
  { href: "/admin/stripe-config", label: "Payment Config",  icon: CreditCard },
  { href: "/admin/payments",      label: "Payments",        icon: CreditCard },
  { href: "/admin/disputes",      label: "Disputes",        icon: ShieldAlert },
];

const EDITORIAL_ITEMS = [
  { href: "/admin/editorial", label: "Editorial & Outreach", icon: BookOpenCheck },
];

function NavSection({ title, items }: { title: string; items: { href: string; label: string; icon: React.ElementType }[] }) {
  const [location] = useLocation();
  return (
    <div className="mb-4">
      <p className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-1.5 px-2">{title}</p>
      {items.map((item) => {
        const Icon = item.icon;
        const active = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            }`}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Sidebar */}
      <aside className="w-72 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <Link href="/admin" className="flex items-center gap-2 group outline-none">
            <ProcuraLogo variant="inverse" className="w-[220px] h-auto" />
          </Link>
        </div>

        <div className="flex-1 py-6 px-4 flex flex-col overflow-y-auto gap-0">
          <NavSection title="Procurement" items={PROCUREMENT_ITEMS} />
          <Separator className="my-2 opacity-30" />
          <NavSection title="Catalogue" items={CATALOGUE_ITEMS} />
          <Separator className="my-2 opacity-30" />
          <NavSection title="Supply Chain" items={SUPPLY_CHAIN_ITEMS} />
          <Separator className="my-2 opacity-30" />
          <NavSection title="Editorial" items={EDITORIAL_ITEMS} />
          <Separator className="my-2 opacity-30" />
          <NavSection title="Settings" items={SETTINGS_ITEMS} />
        </div>

        {/* User footer */}
        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-sm font-bold text-sidebar-accent-foreground flex-shrink-0">
              {user?.firstName?.[0] ?? user?.email?.[0]?.toUpperCase() ?? "A"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.firstName ?? user?.email ?? "Admin"}
              </p>
              <p className="text-xs text-sidebar-foreground/50">Admin</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            onClick={() => logout()}
          >
            <LogOut className="w-4 h-4 mr-2" />Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
