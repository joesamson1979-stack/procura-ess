import { Link, useLocation, useSearch } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormDescription, FormField,
  FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { useCreateRfq } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Home, Factory, CheckCircle2 } from "lucide-react";
import type { RfqInputCustomerType } from "@workspace/api-client-react";

const formSchema = z.object({
  company: z.string().min(1, "Your name or company name is required"),
  contactName: z.string().min(1, "Contact name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(1, "Phone number is required"),
  municipality: z.string().min(1, "Municipality is required"),
  projectType: z.string().min(1, "Please describe your main goal"),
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
  const search = useSearch();
  const { toast } = useToast();
  const createRfq = useCreateRfq();

  const defaultType: "residential" | "commercial" =
    new URLSearchParams(search).get("type") === "commercial" ? "commercial" : "residential";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      company: "", contactName: "", email: "", phone: "",
      municipality: "", projectType: "",
      customerType: defaultType,
      hasSolar: false, backupRequired: false, vppInterest: false,
      existingInverter: "", preferredManufacturer: "", targetInstallationDate: "", notes: "",
    },
  });

  const hasSolar = form.watch("hasSolar");
  const customerType = form.watch("customerType");
  const isCommercial = customerType === "commercial";

  function onSubmit(values: FormValues) {
    createRfq.mutate(
      { data: { ...values, customerType: values.customerType as RfqInputCustomerType } },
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
            <Link href="/"><ArrowLeft className="w-4 h-4 mr-2" />Back to home</Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
                {isCommercial ? "Request a Project Quote" : "Get Installation Quotes"}
              </h1>
              <p className="text-muted-foreground leading-relaxed mb-6">
                {isCommercial
                  ? "Tell us about your commercial or industrial project. Our team will scope the right BESS solution and gather detailed proposals from qualified installation companies."
                  : "Tell us about your home or business and your energy goals. We'll match you with approved local installers and gather competitive installation quotes on your behalf."}
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {["No obligation", "Vetted, licensed installers only", "Response within 1–2 business days"].map(t => (
                  <span key={t} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />{t}
                  </span>
                ))}
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="p-8 md:p-10 space-y-10">
                {/* 1. Customer Type */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">1. What Kind of Customer Are You?</h3>
                  <FormField control={form.control} name="customerType" render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} value={field.value}
                          className="flex flex-col space-y-1 sm:flex-row sm:space-y-0 sm:space-x-4">
                          <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-lg flex-1 cursor-pointer hover:bg-muted/50 transition-colors">
                            <FormControl><RadioGroupItem value="residential" /></FormControl>
                            <div className="flex items-center gap-2">
                              <Home className="w-4 h-4 text-muted-foreground" />
                              <FormLabel className="font-normal cursor-pointer">Homeowner / Small Business</FormLabel>
                            </div>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-lg flex-1 cursor-pointer hover:bg-muted/50 transition-colors">
                            <FormControl><RadioGroupItem value="commercial" /></FormControl>
                            <div className="flex items-center gap-2">
                              <Factory className="w-4 h-4 text-muted-foreground" />
                              <FormLabel className="font-normal cursor-pointer">Commercial & Industrial</FormLabel>
                            </div>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                {/* 2. Contact */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">2. Your Contact Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="company" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isCommercial ? "Company Name *" : "Your Name or Company *"}</FormLabel>
                        <FormControl>
                          <Input placeholder={isCommercial ? "Acme Manufacturing Oy" : "Matti Meikäläinen or Yritys Oy"} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Name *</FormLabel>
                        <FormControl><Input placeholder="Matti Meikäläinen" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address *</FormLabel>
                        <FormControl><Input type="email" placeholder="matti@example.fi" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number *</FormLabel>
                        <FormControl><Input type="tel" placeholder="+358 40 123 4567" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* 3. Project */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">3. Project Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="municipality" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Municipality *</FormLabel>
                        <FormControl><Input placeholder="e.g. Helsinki, Tampere, Turku" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="projectType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>What Is the Main Goal? *</FormLabel>
                        <FormControl>
                          <Input placeholder={isCommercial ? "e.g. Peak demand reduction, grid balancing (FCR), backup power" : "e.g. Lower electricity bills, backup during outages, reduce grid imports"} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="requestedCapacityKwh" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isCommercial ? "Required Capacity (kWh)" : "Approximate Battery Size Needed (kWh)"}</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder={isCommercial ? "0" : "e.g. 10"} {...field} value={field.value || ""} />
                        </FormControl>
                        <FormDescription>{isCommercial ? "Leave blank if unsure — we will advise." : "Not sure? Leave blank and we'll advise based on your goals."}</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="targetInstallationDate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Installation Date</FormLabel>
                        <FormControl><Input type="date" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* 4. Technical */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b border-border pb-2">
                    4. Technical Details <span className="text-muted-foreground font-normal text-sm">(optional)</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <FormField control={form.control} name="hasSolar" render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Existing Solar PV</FormLabel>
                            <FormDescription>Does the site already have solar panels?</FormDescription>
                          </div>
                          <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                      )} />
                      {hasSolar && (
                        <div className="space-y-4 p-4 border border-border/50 bg-muted/20 rounded-lg animate-in fade-in zoom-in slide-in-from-top-4 duration-300">
                          <FormField control={form.control} name="existingSolarCapacityKwp" render={({ field }) => (
                            <FormItem>
                              <FormLabel>{isCommercial ? "Solar System Size (kWp)" : "Solar System Size"}</FormLabel>
                              <FormControl><Input type="number" step="0.1" placeholder="0.0" {...field} value={field.value || ""} /></FormControl>
                              {!isCommercial && <FormDescription>In kilowatts-peak (kWp) — usually found on your inverter or installer paperwork. Leave blank if unsure.</FormDescription>}
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="existingInverter" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Existing Inverter Brand / Model</FormLabel>
                              <FormControl><Input placeholder="e.g. Fronius Symo 10.0" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                      )}
                    </div>
                    <div className="space-y-6">
                      <FormField control={form.control} name="backupRequired" render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Backup Power</FormLabel>
                            <FormDescription>Is off-grid backup capability important to you?</FormDescription>
                          </div>
                          <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="vppInterest" render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              {isCommercial ? "Grid Services Interest (VPP / FCR)" : "Earn from your battery"}
                            </FormLabel>
                            <FormDescription>
                              {isCommercial
                                ? "Interested in VPP aggregation or FCR frequency reserve revenue?"
                                : "Would you like your battery to earn money by helping balance the electricity grid? We can explain the options at quote stage."}
                            </FormDescription>
                          </div>
                          <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                      )} />
                    </div>
                  </div>
                  <FormField control={form.control} name="preferredManufacturer" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Brand (Optional)</FormLabel>
                      <FormControl><Input placeholder="e.g. Sonnen, Huawei, Sungrow — or leave blank for best match" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Anything Else We Should Know?</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={isCommercial
                            ? "Site access constraints, grid connection details, planning requirements..."
                            : "Budget range, specific concerns, upcoming works, or anything that would help us find the right match..."}
                          className="min-h-32 resize-y" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <Button type="submit" size="lg" className="w-full h-14 text-lg font-semibold" disabled={createRfq.isPending}>
                  {createRfq.isPending
                    ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Submitting...</>
                    : isCommercial ? "Submit Quote Request" : "Submit Quote Request"}
                </Button>
                <p className="text-center text-xs text-muted-foreground -mt-4">
                  By submitting you agree to our <a href="#" className="underline hover:text-foreground">Privacy Policy</a>.
                  We will never share your details with third parties without your consent.
                </p>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
