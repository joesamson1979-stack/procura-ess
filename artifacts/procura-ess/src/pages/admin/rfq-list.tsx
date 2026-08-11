import { useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { useListRfqs } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Search, SlidersHorizontal, Eye } from "lucide-react";
import { StatusBadge } from "./dashboard";

const STATUSES = ['All', 'New', 'InReview', 'Quoted', 'Won', 'Lost', 'Cancelled'];

export default function RfqListPage() {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  
  // Real implementation would debounce search, doing simple client side or server side
  const { data: rfqs, isLoading } = useListRfqs(
    statusFilter !== 'All' ? { status: statusFilter } : {}
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Request for Quotations</h1>
            <p className="text-muted-foreground">Manage and track all customer RFQs.</p>
          </div>
        </div>

        <Card className="border-border shadow-sm">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 justify-between items-center bg-muted/10">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search RFQs..." className="pl-9 bg-background" disabled />
            </div>
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
                <SlidersHorizontal className="w-4 h-4" />
                Filter:
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px] bg-background">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => (
                    <SelectItem key={s} value={s}>{s === 'InReview' ? 'In Review' : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[120px]">RFQ Number</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Municipality</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                      Loading RFQs...
                    </TableCell>
                  </TableRow>
                ) : rfqs && rfqs.length > 0 ? (
                  rfqs.map((rfq) => (
                    <TableRow key={rfq.id} className="hover:bg-muted/10">
                      <TableCell className="font-medium text-primary">
                        <Link href={`/admin/rfqs/${rfq.id}`}>{rfq.rfqNumber}</Link>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-foreground">{rfq.company}</div>
                        <div className="text-xs text-muted-foreground">{rfq.projectType}</div>
                      </TableCell>
                      <TableCell>{rfq.municipality}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(rfq.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={rfq.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/admin/rfqs/${rfq.id}`}>
                            <Eye className="w-4 h-4" />
                            <span className="sr-only">View</span>
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                      No RFQs found matching the selected filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}