import { useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, ExternalLink } from "lucide-react";

const STATUS_TABS = ["All", "Pending", "MoreInfoRequired", "Approved", "Rejected", "Suspended"];

const STATUS_COLORS: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700 border-amber-200",
  MoreInfoRequired: "bg-blue-100 text-blue-700 border-blue-200",
  Approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Rejected: "bg-red-100 text-red-700 border-red-200",
  Suspended: "bg-gray-100 text-gray-600 border-gray-200",
};

async function fetchApplications(status?: string): Promise<any[]> {
  const params = status && status !== "All" ? `?status=${status}` : "";
  const res = await fetch(`/api/installer-applications${params}`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load applications");
  return res.json();
}

export default function InstallerApplicationListPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const { data = [], isLoading } = useQuery({
    queryKey: ["/api/installer-applications", statusFilter],
    queryFn: () => fetchApplications(statusFilter),
  });

  const filtered = data.filter((a: any) =>
    !search ||
    a.companyName?.toLowerCase().includes(search.toLowerCase()) ||
    a.applicationNumber?.toLowerCase().includes(search.toLowerCase()) ||
    a.municipality?.toLowerCase().includes(search.toLowerCase()) ||
    a.contactName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Installer Applications</h1>
            <p className="text-muted-foreground text-sm mt-1">Review and manage installer network applications</p>
          </div>
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-1 mb-6 border border-border rounded-lg p-1 bg-muted/30 flex-wrap">
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex-shrink-0 ${
                statusFilter === s ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {s === "MoreInfoRequired" ? "More Info" : s}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by company, reference, municipality..." className="pl-9" />
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">No applications found</div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reference</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Company</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Contact</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Municipality</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Submitted</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((app: any) => (
                  <tr key={app.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{app.applicationNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{app.companyName}</p>
                      {app.businessId && <p className="text-xs text-muted-foreground">{app.businessId}</p>}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <p>{app.contactName}</p>
                      <p className="text-xs text-muted-foreground">{app.email}</p>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{app.municipality}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {new Date(app.createdAt).toLocaleDateString("fi-FI")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`border text-xs ${STATUS_COLORS[app.status] || "bg-gray-100 text-gray-600"}`}>
                        {app.status === "MoreInfoRequired" ? "More Info" : app.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/installer-applications/${app.id}`}
                        className="flex items-center gap-1 text-primary hover:underline text-xs font-medium">
                        Review <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
