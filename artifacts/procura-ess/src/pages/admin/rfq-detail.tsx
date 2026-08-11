import { useState, useEffect, useRef } from "react";
import { useLocation, useParams, Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { useGetRfq, useUpdateRfq, getGetRfqQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { ArrowLeft, Building2, User, MapPin, Zap, Calendar, Battery, Phone, Mail, Loader2, Save, Users, Factory } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "./dashboard";
import { RfqUpdateStatus } from "@workspace/api-client-react/src/generated/api.schemas";

const STATUSES: RfqUpdateStatus[] = ['New', 'InReview', 'Quoted', 'Won', 'Lost', 'Cancelled'];

export default function RfqDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: rfq, isLoading } = useGetRfq(id, { query: { enabled: !!id, queryKey: getGetRfqQueryKey(id) } });
  const updateRfq = useUpdateRfq();

  const [notes, setNotes] = useState("");
  const initializedForId = useRef<number | null>(null);

  useEffect(() => {
    if (rfq && initializedForId.current !== rfq.id) {
      setNotes(rfq.adminNotes || "");
      initializedForId.current = rfq.id;
    }
  }, [rfq]);

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!rfq) {
    return (
      <AdminLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold mb-4 text-foreground">RFQ Not Found</h2>
          <Button onClick={() => setLocation("/admin/rfqs")}>Back to RFQ List</Button>
        </div>
      </AdminLayout>
    );
  }

  const handleStatusChange = (newStatus: RfqUpdateStatus) => {
    updateRfq.mutate(
      { id, data: { status: newStatus } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetRfqQueryKey(id), data);
          toast({
            title: "Status Updated",
            description: `RFQ status changed to ${newStatus}`,
          });
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Could not update RFQ status",
          });
        }
      }
    );
  };

  const handleNotesSave = () => {
    updateRfq.mutate(
      { id, data: { adminNotes: notes } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetRfqQueryKey(id), data);
          toast({
            title: "Notes Saved",
            description: "Internal notes have been updated.",
          });
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Could not save notes",
          });
        }
      }
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="shrink-0 rounded-full bg-muted/50 hover:bg-muted">
            <Link href="/admin/rfqs">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{rfq.rfqNumber}</h1>
                <StatusBadge status={rfq.status} />
              </div>
              <p className="text-muted-foreground text-sm">
                Submitted on {format(new Date(rfq.createdAt), "MMMM d, yyyy 'at' HH:mm")}
              </p>
            </div>
            
            <div className="flex items-center gap-3 bg-card border border-border p-2 rounded-lg shadow-sm">
              <span className="text-sm font-medium text-muted-foreground whitespace-nowrap pl-2">Update Status:</span>
              <Select value={rfq.status} onValueChange={(v) => handleStatusChange(v as RfqUpdateStatus)}>
                <SelectTrigger className="w-[140px] font-semibold border-none bg-transparent focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => (
                    <SelectItem key={s} value={s}>{s === 'InReview' ? 'In Review' : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Project Details */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border">
                <CardTitle>Project Specifications</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                  <DetailItem icon={Building2} label="Project Type" value={rfq.projectType} />
                  <DetailItem icon={MapPin} label="Location" value={rfq.municipality} />
                  <DetailItem icon={Users} label="Segment" value={rfq.customerType === 'residential' ? 'Residential' : 'Commercial & Industrial'} />
                  <DetailItem icon={Calendar} label="Target Date" value={rfq.targetInstallationDate || 'Not specified'} />
                  
                  <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                    <DetailItem icon={Battery} label="Requested Capacity" value={rfq.requestedCapacityKwh ? `${rfq.requestedCapacityKwh} kWh` : 'To be sized'} />
                    <DetailItem icon={Factory} label="Preferred Brand" value={rfq.preferredManufacturer || 'Any tier-1'} />
                  </div>

                  <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2">
                    <h4 className="text-sm font-semibold text-foreground mb-4">Technical Requirements</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <RequirementItem label="Existing Solar PV" value={rfq.hasSolar} details={rfq.hasSolar ? `${rfq.existingSolarCapacityKwp} kWp ${rfq.existingInverter ? `(${rfq.existingInverter})` : ''}` : null} />
                      <RequirementItem label="Backup Power Required" value={rfq.backupRequired} />
                      <RequirementItem label="VPP / FCR Interest" value={rfq.vppInterest} />
                    </div>
                  </div>
                  
                  {rfq.notes && (
                    <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2">
                      <h4 className="text-sm font-semibold text-foreground mb-2">Customer Notes</h4>
                      <div className="p-4 bg-muted/30 rounded-lg text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                        {rfq.notes}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Contact Details */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border">
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="font-semibold text-lg text-foreground mb-2">{rfq.company}</div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>{rfq.contactName}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <a href={`mailto:${rfq.email}`} className="text-primary hover:underline">{rfq.email}</a>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <a href={`tel:${rfq.phone}`} className="text-primary hover:underline">{rfq.phone}</a>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Internal Notes */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle>Internal Notes</CardTitle>
                  <CardDescription>Visible only to admin team</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <Textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about pricing, availability, or correspondence..."
                  className="min-h-32 resize-y text-sm bg-background"
                />
                <Button 
                  onClick={handleNotesSave} 
                  disabled={updateRfq.isPending}
                  className="w-full"
                >
                  {updateRfq.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Save Notes
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <div className="font-semibold text-foreground">{value}</div>
    </div>
  );
}

function RequirementItem({ label, value, details }: { label: string, value: boolean, details?: string | null }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-muted/10">
      <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${value ? 'bg-primary text-primary-foreground' : 'bg-muted-foreground/30 text-background'}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-2.5 h-2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <div>
        <div className={`text-sm font-medium ${value ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</div>
        {details && <div className="text-xs text-muted-foreground mt-1">{details}</div>}
      </div>
    </div>
  );
}
