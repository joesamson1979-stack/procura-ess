import { useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, ExternalLink, Plus } from "lucide-react";

const STATUS_TABS = ["All", "Enquiry", "Quoted", "InDesign", "InSupply", "AwaitingInstallation", "Installing", "Commissioned", "Closed"];

const STATUS_COLORS: Record<string, string> = {
  Enquiry: "bg-gray-100 text-gray-600 border-gray-200",
  Quoted: "bg-blue-100 text-blue-700 border-blue-200",
  InDesign: "bg-indigo-100 text-indigo-700 border-indigo-200",
  InSupply: "bg-amber-100 text-amber-700 border-amber-200",
  AwaitingInstallation: "bg-orange-100 text-orange-700 border-orange-200",
  Installing: "bg-purple-100 text-purple-700 border-purple-200",
  Commissioned: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Closed: "bg-gray-100 text-gray-500 border-gray-200",
};

const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial & Industrial",
};

async function fetchProjects(status?: string): Promise<any[]> {
  const params = status && status !== "All" ? `?status=${status}` : "";
  const res = await fetch(`/api/projects${params}`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load projects");
  return res.json();
}

export default function ProjectListPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const { data = [], isLoading } = useQuery({
    queryKey: ["/api/projects", statusFilter],
    queryFn: () => fetchProjects(statusFilter),
  });

  const filtered = data.filter((p: any) =>
    !search ||
    p.projectNumber?.toLowerCase().includes(search.toLowerCase()) ||
    p.municipality?.toLowerCase().includes(search.toLowerCase()) ||
    p.projectType?.toLowerCase().includes(search.toLowerCase()) ||
    p.rfq?.rfqNumber?.toLowerCase().includes(search.toLowerCase())
  );

  const STATUS_SHORT_LABELS: Record<string, string> = {
    AwaitingInstallation: "Awaiting",
    Commissioned: "Done",
  };

  return (
    <AdminLayout>
      <div className="p-6 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Projects</h1>
            <p className="text-muted-foreground text-sm mt-1">Track BESS projects from enquiry to commissioning</p>
          </div>
          <Button size="sm" disabled className="opacity-50" title="Create projects from RFQ detail view">
            <Plus className="w-4 h-4 mr-2" />New Project
          </Button>
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-1 mb-6 border border-border rounded-lg p-1 bg-muted/30 flex-wrap">
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex-shrink-0 ${
                statusFilter === s ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {STATUS_SHORT_LABELS[s] || s}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by project number, municipality, type..." className="pl-9" />
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">No projects found</div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Project #</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Municipality</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Capacity</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden xl:table-cell">Created</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((project: any) => (
                  <tr key={project.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{project.projectNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{project.projectType || "BESS"}</p>
                      {project.rfq && <p className="text-xs text-muted-foreground">RFQ {project.rfq.rfqNumber}</p>}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{project.municipality || "—"}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {CUSTOMER_TYPE_LABELS[project.customerType] || project.customerType || "—"}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {project.requestedCapacityKwh ? `${project.requestedCapacityKwh} kWh` : "—"}
                    </td>
                    <td className="px-4 py-3 hidden xl:table-cell text-muted-foreground">
                      {new Date(project.createdAt).toLocaleDateString("fi-FI")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`border text-xs ${STATUS_COLORS[project.status] || "bg-gray-100 text-gray-600"}`}>
                        {STATUS_SHORT_LABELS[project.status] || project.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/projects/${project.id}`}
                        className="flex items-center gap-1 text-primary hover:underline text-xs font-medium">
                        Open <ExternalLink className="w-3 h-3" />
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
