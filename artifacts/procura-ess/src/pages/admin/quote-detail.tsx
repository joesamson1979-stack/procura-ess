import { useState, useEffect, useRef } from "react";
import { useLocation, useParams, Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { 
  useGetQuote, useUpdateQuote, getGetQuoteQueryKey, 
  useListProducts, useCreateQuoteItem, useUpdateQuoteItem, useDeleteQuoteItem,
  useGetRfq, getGetRfqQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, Loader2, Save, Plus, Trash2, Lock, Euro, Calculator, ChevronRight, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "./dashboard";
import type { QuoteUpdateStatus } from "@workspace/api-client-react";

const STATUSES: QuoteUpdateStatus[] = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Cancelled'];

const headerSchema = z.object({
  validUntil: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  shippingCost: z.coerce.number().min(0).optional(),
  vatPercent: z.coerce.number().min(0).max(100).optional()
});

type HeaderFormValues = z.infer<typeof headerSchema>;

export default function QuoteDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: quote, isLoading: quoteLoading } = useGetQuote(id, { query: { enabled: !!id, queryKey: getGetQuoteQueryKey(id) } });
  const { data: products } = useListProducts();
  const rfqId = quote?.rfqId;
  const { data: rfq } = useGetRfq(rfqId as number, { query: { enabled: !!rfqId, queryKey: getGetRfqQueryKey(rfqId as number) } });

  const updateQuote = useUpdateQuote();
  const createItem = useCreateQuoteItem();
  const updateItem = useUpdateQuoteItem();
  const deleteItem = useDeleteQuoteItem();

  const form = useForm<HeaderFormValues>({
    resolver: zodResolver(headerSchema),
    defaultValues: {
      validUntil: "",
      terms: "",
      notes: "",
      shippingCost: 0,
      vatPercent: 24,
    }
  });

  // New Item State
  const [newItem, setNewItem] = useState<{
    productId: string;
    quantity: string;
    unitCost: string;
    freightCost: string;
    unitPrice: string;
  }>({
    productId: "",
    quantity: "1",
    unitCost: "0",
    freightCost: "0",
    unitPrice: "0"
  });

  const initializedForId = useRef<number | null>(null);

  useEffect(() => {
    if (quote && initializedForId.current !== quote.id) {
      form.reset({
        validUntil: quote.validUntil ? quote.validUntil.split('T')[0] : "",
        terms: quote.terms || "",
        notes: quote.notes || "",
        shippingCost: quote.shippingCost || 0,
        vatPercent: quote.vatPercent ?? 24,
      });
      initializedForId.current = quote.id;
    }
  }, [quote, form]);

  if (quoteLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!quote) {
    return (
      <AdminLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold mb-4 text-foreground">Quote Not Found</h2>
          <Button onClick={() => setLocation("/admin/quotes")}>Back to Quotes</Button>
        </div>
      </AdminLayout>
    );
  }

  const handleStatusChange = (newStatus: QuoteUpdateStatus) => {
    updateQuote.mutate(
      { id, data: { status: newStatus } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetQuoteQueryKey(id), data);
          toast({ title: "Status Updated", description: `Quote status changed to ${newStatus}` });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Update failed", description: "Could not update quote status" });
        }
      }
    );
  };

  const handleSaveHeader = (values: HeaderFormValues) => {
    updateQuote.mutate(
      { 
        id, 
        data: { 
          validUntil: values.validUntil || undefined,
          terms: values.terms,
          notes: values.notes,
          shippingCost: values.shippingCost,
          vatPercent: values.vatPercent
        } 
      },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetQuoteQueryKey(id), data);
          toast({ title: "Quote Updated", description: "Header details saved successfully." });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Update failed", description: "Could not save quote details." });
        }
      }
    );
  };

  const handleAddItem = () => {
    if (!newItem.productId) {
      toast({ variant: "destructive", title: "Missing Product", description: "Please select a product." });
      return;
    }
    
    createItem.mutate(
      { 
        id, 
        data: {
          productId: parseInt(newItem.productId, 10),
          quantity: parseInt(newItem.quantity, 10) || 1,
          unitCost: Number(newItem.unitCost) || 0,
          freightCost: Number(newItem.freightCost) || 0,
          unitPrice: Number(newItem.unitPrice) || 0,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetQuoteQueryKey(id) });
          setNewItem({ productId: "", quantity: "1", unitCost: "0", freightCost: "0", unitPrice: "0" });
          toast({ title: "Item Added", description: "Line item added to quote." });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to add", description: "Could not add line item." });
        }
      }
    );
  };

  const handleUpdateItem = (itemId: number, field: string, value: string) => {
    updateItem.mutate(
      {
        id,
        itemId,
        data: {
          [field]: field === 'quantity' ? parseInt(value, 10) : Number(value)
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetQuoteQueryKey(id) });
        }
      }
    );
  };

  const handleDeleteItem = (itemId: number) => {
    deleteItem.mutate(
      { id, itemId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetQuoteQueryKey(id) });
          toast({ title: "Item Deleted", description: "Line item removed from quote." });
        }
      }
    );
  };

  const items = quote.items || [];
  
  const shipCost = form.watch("shippingCost") || 0;
  const vatRate = form.watch("vatPercent") || 0;
  
  const subtotal = items.reduce((sum, item) => sum + ((item.unitPrice || 0) * item.quantity), 0);
  const vatAmount = (vatRate / 100) * (subtotal + shipCost);
  const totalCustomerPrice = subtotal + shipCost + vatAmount;

  const totalInternalCost = items.reduce((sum, item) => sum + (((item.unitCost || 0) + (item.freightCost || 0)) * item.quantity), 0);
  const blendedMarginPercent = totalCustomerPrice > 0 ? ((totalCustomerPrice - totalInternalCost) / totalCustomerPrice * 100) : 0;

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="shrink-0 rounded-full bg-muted/50 hover:bg-muted">
            <Link href={`/admin/rfqs/${quote.rfqId}`}>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{quote.quoteNumber}</h1>
                <StatusBadge status={quote.status} />
              </div>
              <div className="text-muted-foreground text-sm flex items-center gap-2">
                <Link href={`/admin/rfqs/${quote.rfqId}`} className="hover:text-primary hover:underline font-medium">
                  RFQ-{quote.rfqId}
                </Link>
                {rfq && <span>• {rfq.company}</span>}
              </div>
            </div>
            
            <div className="flex items-center gap-3 bg-card border border-border p-2 rounded-lg shadow-sm">
              <span className="text-sm font-medium text-muted-foreground whitespace-nowrap pl-2">Status:</span>
              <Select value={quote.status} onValueChange={(v) => handleStatusChange(v as QuoteUpdateStatus)}>
                <SelectTrigger className="w-[140px] font-semibold border-none bg-transparent focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 space-y-6">
            
            {/* Quote Header Editor */}
            <Card className="border-border shadow-sm">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSaveHeader)}>
                  <CardHeader className="bg-muted/10 border-b border-border pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-muted-foreground" /> 
                        Quote Details
                      </CardTitle>
                      <Button type="submit" disabled={updateQuote.isPending} size="sm" className="gap-2">
                        {updateQuote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Details
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="validUntil"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Valid Until</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="shippingCost"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Shipping Cost (€)</FormLabel>
                                <FormControl>
                                  <Input type="number" min="0" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="vatPercent"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>VAT (%)</FormLabel>
                                <FormControl>
                                  <Input type="number" min="0" max="100" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="terms"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Terms & Conditions</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Standard terms..."
                                  className="resize-none h-20 text-sm" 
                                  {...field}
                                />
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
                              <FormLabel>Internal Notes</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Visible only to admins..."
                                  className="resize-none h-20 text-sm bg-amber-50/30 dark:bg-amber-950/10 border-amber-200/50" 
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </form>
              </Form>
            </Card>

            {/* Line Items */}
            <Card className="border-border shadow-sm overflow-hidden">
              <CardHeader className="bg-muted/10 border-b border-border pb-4">
                <CardTitle>Line Items</CardTitle>
                <CardDescription>Configure products and pricing for this quote.</CardDescription>
              </CardHeader>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase bg-muted/30 border-b border-border">
                    <tr>
                      <th className="px-4 py-3 font-medium text-muted-foreground w-1/4">Product</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground w-20">Qty</th>
                      <th className="px-4 py-3 font-medium bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-500 w-28">
                        <div className="flex items-center gap-1"><Lock className="w-3 h-3" /> Unit Cost</div>
                      </th>
                      <th className="px-4 py-3 font-medium bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-500 w-28">
                        <div className="flex items-center gap-1"><Lock className="w-3 h-3" /> Freight</div>
                      </th>
                      <th className="px-4 py-3 font-medium text-muted-foreground w-32">Unit Price</th>
                      <th className="px-4 py-3 font-medium text-amber-600 dark:text-amber-500 w-24">Margin</th>
                      <th className="px-4 py-3 font-medium text-right text-muted-foreground w-16"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((item) => {
                      const uPrice = item.unitPrice || 0;
                      const uCost = item.unitCost || 0;
                      const fCost = item.freightCost || 0;
                      const marginRaw = uPrice > 0 ? ((uPrice - uCost - fCost) / uPrice) * 100 : 0;
                      const marginStr = marginRaw.toFixed(1) + "%";

                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors group">
                          <td className="px-4 py-3 font-medium text-foreground">
                            {products?.find(p => p.id === item.productId)?.name || `Product #${item.productId}`}
                          </td>
                          <td className="px-4 py-3">
                            <Input 
                              type="number" 
                              defaultValue={item.quantity}
                              onBlur={(e) => handleUpdateItem(item.id, 'quantity', e.target.value)}
                              className="h-8 w-16 px-2 py-1 text-sm bg-background border-transparent group-hover:border-border hover:border-border focus:border-ring" 
                            />
                          </td>
                          <td className="px-4 py-3 bg-amber-50/30 dark:bg-amber-950/10">
                            <div className="relative">
                              <span className="absolute left-2 top-1.5 text-muted-foreground text-xs">€</span>
                              <Input 
                                type="number" 
                                defaultValue={item.unitCost || 0}
                                onBlur={(e) => handleUpdateItem(item.id, 'unitCost', e.target.value)}
                                className="h-8 w-24 pl-5 pr-2 py-1 text-sm bg-transparent border-transparent group-hover:border-amber-200 dark:group-hover:border-amber-900/50 hover:border-amber-300 focus:border-amber-400 focus:bg-background" 
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 bg-amber-50/30 dark:bg-amber-950/10">
                            <div className="relative">
                              <span className="absolute left-2 top-1.5 text-muted-foreground text-xs">€</span>
                              <Input 
                                type="number" 
                                defaultValue={item.freightCost || 0}
                                onBlur={(e) => handleUpdateItem(item.id, 'freightCost', e.target.value)}
                                className="h-8 w-24 pl-5 pr-2 py-1 text-sm bg-transparent border-transparent group-hover:border-amber-200 dark:group-hover:border-amber-900/50 hover:border-amber-300 focus:border-amber-400 focus:bg-background" 
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="relative">
                              <span className="absolute left-2 top-1.5 text-muted-foreground text-xs">€</span>
                              <Input 
                                type="number" 
                                defaultValue={item.unitPrice || 0}
                                onBlur={(e) => handleUpdateItem(item.id, 'unitPrice', e.target.value)}
                                className="h-8 w-28 pl-5 pr-2 py-1 text-sm font-semibold bg-background border-transparent group-hover:border-border hover:border-border focus:border-ring" 
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-amber-600 dark:text-amber-500 font-medium">
                            {marginStr}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDeleteItem(item.id)}
                              className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}

                    {/* Add Item Row */}
                    <tr className="bg-muted/20">
                      <td className="px-4 py-3">
                        <Select value={newItem.productId} onValueChange={(v) => setNewItem({...newItem, productId: v})}>
                          <SelectTrigger className="h-9 bg-background">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products?.map(p => (
                              <SelectItem key={p.id} value={p.id.toString()}>
                                {p.name} <span className="text-muted-foreground text-xs ml-2">({p.category})</span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3">
                        <Input 
                          type="number" 
                          value={newItem.quantity} 
                          onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                          className="h-9 w-16 px-2 py-1 text-sm bg-background" 
                        />
                      </td>
                      <td className="px-4 py-3 bg-amber-50/50 dark:bg-amber-950/20">
                        <Input 
                          type="number" 
                          value={newItem.unitCost} 
                          onChange={(e) => setNewItem({...newItem, unitCost: e.target.value})}
                          className="h-9 w-24 px-2 py-1 text-sm bg-background" 
                        />
                      </td>
                      <td className="px-4 py-3 bg-amber-50/50 dark:bg-amber-950/20">
                        <Input 
                          type="number" 
                          value={newItem.freightCost} 
                          onChange={(e) => setNewItem({...newItem, freightCost: e.target.value})}
                          className="h-9 w-24 px-2 py-1 text-sm bg-background" 
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Input 
                          type="number" 
                          value={newItem.unitPrice} 
                          onChange={(e) => setNewItem({...newItem, unitPrice: e.target.value})}
                          className="h-9 w-28 px-2 py-1 text-sm bg-background" 
                        />
                      </td>
                      <td className="px-4 py-3">
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button 
                          size="sm" 
                          onClick={handleAddItem}
                          disabled={createItem.isPending}
                          className="w-full gap-1 px-2 h-9"
                        >
                          <Plus className="w-4 h-4" /> Add
                        </Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>

          </div>

          <div className="xl:col-span-1 space-y-6">
            
            {/* Customer Totals */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border pb-4">
                <CardTitle className="text-lg">Customer Totals</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">€ {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="font-medium">€ {shipCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">VAT ({vatRate}%)</span>
                    <span className="font-medium">€ {vatAmount.toFixed(2)}</span>
                  </div>
                  <div className="pt-3 border-t border-border flex justify-between items-center text-base">
                    <span className="font-bold text-foreground">Total Price</span>
                    <span className="font-bold text-foreground">€ {totalCustomerPrice.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Internal Profitability */}
            <Card className="border-amber-200 dark:border-amber-900/50 shadow-sm overflow-hidden bg-amber-50/20 dark:bg-amber-950/10">
              <CardHeader className="bg-amber-100/50 dark:bg-amber-900/20 border-b border-amber-200/50 dark:border-amber-900/50 pb-4">
                <CardTitle className="text-lg flex items-center gap-2 text-amber-900 dark:text-amber-500">
                  <Lock className="w-4 h-4" /> 
                  Internal Margins
                </CardTitle>
                <CardDescription className="text-amber-800/70 dark:text-amber-600/70">
                  Internal — not shared with customer
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-amber-900/70 dark:text-amber-500/70">Total Cost (Items + Freight)</span>
                    <span className="font-medium text-amber-950 dark:text-amber-400">€ {totalInternalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-amber-900/70 dark:text-amber-500/70">Net Revenue (Excl. VAT)</span>
                    <span className="font-medium text-amber-950 dark:text-amber-400">€ {(subtotal + shipCost).toFixed(2)}</span>
                  </div>
                  <div className="pt-4 border-t border-amber-200/50 dark:border-amber-900/50 flex justify-between items-center">
                    <span className="font-bold text-amber-900 dark:text-amber-500">Blended Margin</span>
                    <span className={`font-bold text-lg ${blendedMarginPercent >= 20 ? 'text-emerald-600' : blendedMarginPercent > 10 ? 'text-amber-600' : 'text-red-600'}`}>
                      {blendedMarginPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </AdminLayout>
  );
}