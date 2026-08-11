import { useState } from "react";
import { Link, useLocation } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { useListQuotes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Search, FileText, ArrowRight, Loader2 } from "lucide-react";
import { StatusBadge } from "./dashboard";
import type { QuoteStatus } from "@workspace/api-client-react";

const STATUSES: QuoteStatus[] = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Cancelled'];

export default function QuoteListPage() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'All'>('All');
  
  const { data: quotes, isLoading } = useListQuotes(
    statusFilter !== 'All' ? { status: statusFilter } : {}
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Quotes</h1>
            <p className="text-muted-foreground">Manage and track commercial proposals.</p>
          </div>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="bg-muted/10 border-b border-border pb-4">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative w-full sm:w-96">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search quote number..." 
                  className="pl-9 bg-background"
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Filter Status:</span>
                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                  <SelectTrigger className="w-[140px] bg-background">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    {STATUSES.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 flex justify-center text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : quotes && quotes.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                    <tr>
                      <th className="px-6 py-4 font-medium">Quote No</th>
                      <th className="px-6 py-4 font-medium">RFQ ID</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                      <th className="px-6 py-4 font-medium">Valid Until</th>
                      <th className="px-6 py-4 font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {quotes.map((quote) => (
                      <tr 
                        key={quote.id} 
                        className="hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => setLocation(`/admin/quotes/${quote.id}`)}
                        data-testid={`quote-row-${quote.id}`}
                      >
                        <td className="px-6 py-4 font-medium text-primary">
                          {quote.quoteNumber}
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          <Link href={`/admin/rfqs/${quote.rfqId}`} className="hover:underline hover:text-primary inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            RFQ-{quote.rfqId} <ArrowRight className="w-3 h-3" />
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={quote.status} />
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {quote.validUntil ? format(new Date(quote.validUntil), "MMM d, yyyy") : '-'}
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {format(new Date(quote.createdAt), "MMM d, yyyy")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center">
                <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-medium">No quotes found</h3>
                <p className="text-sm text-muted-foreground mt-1">Try changing your filters or create a new quote from an RFQ.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}