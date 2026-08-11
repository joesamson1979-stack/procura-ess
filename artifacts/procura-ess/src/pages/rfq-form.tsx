import { useState } from "react";
import { Link, useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { useCreateRfq } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import { RfqInputCustomerType } from "@workspace/api-client-react/src/generated/api.schemas";

const formSchema = z.object({
  company: z.string().min(1, "Company name is required"),
  contactName: z.string().min(1, "Contact name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(1, "Phone number is required"),
  municipality: z.string().min(1, "Municipality is required"),
  projectType: z.string().min(1, "Project type is required"),
  customerType: z.enum(["residential", "commercial"]),
  requestedCapacityKwh: z.coerce.number().optional(),
  hasSolar: z.boolean().default(false),
  existingSolarCapacityKwp: z.coerce.number().optional(),
  existingInverter: z.string().optional(),
  backupRequired: z.boolean().default(false),
  vppInterest: z.boolean().default(false),
  preferredManufacturer: z.string().optional(),
  targetInstallationDate: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function RfqFormPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createRfq = useCreateRfq();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      company: "",
      contactName: "",
      email: "",
      phone: "",
      municipality: "",
      projectType: "",
      customerType: "commercial",
      hasSolar: false,
      backupRequired: false,
      vppInterest: false,
      existingInverter: "",
      preferredManufacturer: "",
      targetInstallationDate: "",
      notes: "",
    },
  });

  const hasSolar = form.watch("hasSolar");

  function onSubmit(values: FormValues) {
    createRfq.mutate(
      { 
        data: {
          ...values,
          customerType: values.customerType as RfqInputCustomerType,
        } 
      },
      {
        onSuccess: (data) => {
          setLocation(`/rfq/success?rfqNumber=${encodeURIComponent(data.rfqNumber)}`);
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Submission failed",
            description: "There was a problem submitting your request. Please try again.",
          });
        },
      }
    );
  }

  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-20">
        <div className="container mx-auto max-w-3xl px-4">
          <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to home
            </Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">Request Trade Pricing</h1>
              <p className="text-muted-foreground leading-relaxed">
                Submit project details to receive pricing and availability for tier-1 energy storage systems. Our team typically responds within 24 hours.
              </p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="p-8 md:p-10 space-y-10">
                
                {/* Contact Information */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">1. Contact Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Procura Installers Oy" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="contactName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contact Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Matti Meikäläinen" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address *</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="matti@example.fi" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number *</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+358 40 123 4567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Project Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">2. Project Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="municipality"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Municipality *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Helsinki, Tampere" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="projectType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Type *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Peak Shaving, Backup Power" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="customerType"
                      render={({ field }) => (
                        <FormItem className="space-y-3 col-span-1 md:col-span-2">
                          <FormLabel>Customer Segment *</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-col space-y-1 sm:flex-row sm:space-y-0 sm:space-x-6"
                            >
                              <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-lg flex-1 cursor-pointer hover:bg-muted/50 transition-colors">
                                <FormControl>
                                  <RadioGroupItem value="residential" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer w-full">Residential</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-lg flex-1 cursor-pointer hover:bg-muted/50 transition-colors">
                                <FormControl>
                                  <RadioGroupItem value="commercial" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer w-full">Commercial & Industrial</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="requestedCapacityKwh"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Requested Capacity (kWh)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="0" {...field} value={field.value || ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="targetInstallationDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Installation Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Technical Requirements */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">3. Technical Requirements</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <FormField
                        control={form.control}
                        name="hasSolar"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Existing Solar PV</FormLabel>
                              <FormDescription>Does the site have solar installed?</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      {hasSolar && (
                        <div className="space-y-4 p-4 border border-border/50 bg-muted/20 rounded-lg animate-in fade-in zoom-in slide-in-from-top-4 duration-300">
                          <FormField
                            control={form.control}
                            name="existingSolarCapacityKwp"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Solar Capacity (kWp)</FormLabel>
                                <FormControl>
                                  <Input type="number" step="0.1" placeholder="0.0" {...field} value={field.value || ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="existingInverter"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Existing Inverter Brand/Model</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Fronius Symo 10.0" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-6">
                      <FormField
                        control={form.control}
                        name="backupRequired"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Backup Power</FormLabel>
                              <FormDescription>Is off-grid backup capability required?</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="vppInterest"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">VPP Ready</FormLabel>
                              <FormDescription>Interest in Virtual Power Plant / FCR participation</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="preferredManufacturer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Manufacturer (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Pixii, Huawei, Sungrow" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Any specific technical constraints, delivery requirements, or site details..." 
                            className="min-h-32 resize-y"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full h-14 text-lg font-semibold"
                  disabled={createRfq.isPending}
                >
                  {createRfq.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Submitting Request...
                    </>
                  ) : (
                    "Submit Request for Quotation"
                  )}
                </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}