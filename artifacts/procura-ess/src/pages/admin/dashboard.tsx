import { AdminLayout } from "@/components/admin-layout";
import { useGetAdminStats, useGetRfqActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, FileText, Factory, Users, CheckCircle2, Box } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: activities, isLoading: activityLoading } = useGetRfqActivity({ limit: 10 });

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Overview of system activity and procurement metrics.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total RFQs" 
            value={stats?.totalRfqs} 
            loading={statsLoading} 
            icon={FileText} 
          />
          <StatCard 
            title="New / In Review" 
            value={(stats?.newRfqs || 0) + (stats?.inReviewRfqs || 0)} 
            loading={statsLoading} 
            icon={Activity} 
          />
          <StatCard 
            title="Won RFQs" 
            value={stats?.wonRfqs} 
            loading={statsLoading} 
            icon={CheckCircle2} 
          />
          <StatCard 
            title="Active Installers" 
            value={stats?.totalInstallers} 
            loading={statsLoading} 
            icon={Users} 
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <StatCard 
            title="Products" 
            value={stats?.totalProducts} 
            loading={statsLoading} 
            icon={Box} 
          />
           <StatCard 
            title="Manufacturers" 
            value={stats?.totalManufacturers} 
            loading={statsLoading} 
            icon={Factory} 
          />
           <StatCard 
            title="Suppliers" 
            value={stats?.totalSuppliers} 
            loading={statsLoading} 
            icon={Users} 
          />
        </div>

        {/* Recent Activity */}
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Recent RFQ Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="py-8 text-center text-muted-foreground">Loading activity...</div>
            ) : activities && activities.length > 0 ? (
              <div className="space-y-4">
                {activities.map((rfq) => (
                  <div key={rfq.id} className="flex items-center justify-between p-4 border border-border/50 rounded-lg bg-muted/10 hover:bg-muted/30 transition-colors">
                    <div className="flex flex-col gap-1">
                      <Link href={`/admin/rfqs/${rfq.id}`} className="font-semibold text-primary hover:underline">
                        {rfq.rfqNumber}
                      </Link>
                      <span className="text-sm text-muted-foreground">
                        {rfq.company} • {rfq.municipality} • {rfq.requestedCapacityKwh ? `${rfq.requestedCapacityKwh}kWh` : 'TBD capacity'}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={rfq.status} />
                      <span className="text-xs text-muted-foreground hidden sm:block whitespace-nowrap">
                        {format(new Date(rfq.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground border border-dashed rounded-lg">
                No recent RFQ activity found.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

function StatCard({ title, value, loading, icon: Icon }: { title: string, value?: number, loading: boolean, icon: any }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground/50" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-8 w-16 bg-muted animate-pulse rounded" />
        ) : (
          <div className="text-2xl font-bold text-foreground">{value !== undefined ? value : "-"}</div>
        )}
      </CardContent>
    </Card>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'New': "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    'InReview': "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    'Quoted': "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    'Won': "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    'Accepted': "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    'Lost': "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
    'Rejected': "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-red-200 dark:border-red-800",
    'Cancelled': "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-red-200 dark:border-red-800",
    'Draft': "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
    'Sent': "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  };
  
  const className = styles[status] || "bg-muted text-muted-foreground border-border";
  
  return (
    <Badge variant="outline" className={`px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {status === 'InReview' ? 'In Review' : status}
    </Badge>
  );
}