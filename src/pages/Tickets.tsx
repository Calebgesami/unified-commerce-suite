import { motion } from "framer-motion";
import { Ticket, MapPin, CalendarDays, Loader2, CheckCircle, XCircle } from "lucide-react";
import { EventCardSkeleton } from "@/components/skeletons/EventCardSkeleton";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useState } from "react";
import type { Tables } from "@/integrations/supabase/types";
import { usePageTitle } from "@/hooks/usePageTitle";

type Event = Tables<"events">;
type TicketType = Tables<"ticket_types">;

type PurchaseStatus = "idle" | "form" | "submitting" | "pending" | "completed" | "failed";

const Tickets = () => {
  const { toast } = useToast();
  usePageTitle("Events & Tickets");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedTicketType, setSelectedTicketType] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [purchaseStatus, setPurchaseStatus] = useState<PurchaseStatus>("idle");

  const { data: events, isLoading } = useQuery({
    queryKey: ["public-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("is_active", true).order("event_date", { ascending: true });
      if (error) throw error;
      return data as Event[];
    },
  });

  const { data: ticketTypes } = useQuery({
    queryKey: ["public-ticket-types"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_types").select("*");
      if (error) throw error;
      return data as TicketType[];
    },
  });

  const getEventTickets = (eventId: string) => ticketTypes?.filter((tt) => tt.event_id === eventId) || [];

  const openPurchase = (event: Event) => {
    const tickets = getEventTickets(event.id);
    setSelectedEvent(event);
    setSelectedTicketType(tickets[0]?.id || "");
    setQuantity(1);
    setForm({ name: "", phone: "", email: "" });
    setPurchaseStatus("form");
  };

  const selectedTT = ticketTypes?.find((tt) => tt.id === selectedTicketType);
  const totalPrice = selectedTT ? selectedTT.price * quantity : 0;
  const available = selectedTT ? selectedTT.quantity_available - selectedTT.quantity_sold : 0;

  const handlePurchase = async () => {
    if (!form.name || !form.phone || !selectedTicketType || !selectedEvent) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    setPurchaseStatus("submitting");
    try {
      // Create ticket sale
      const { data: sale, error: saleError } = await supabase.from("ticket_sales").insert({
        event_id: selectedEvent.id,
        ticket_type_id: selectedTicketType,
        quantity,
        total_amount: totalPrice,
        customer_name: form.name,
        customer_phone: form.phone,
        customer_email: form.email || null,
        status: "pending",
      }).select().single();

      if (saleError) throw saleError;

      // Initiate M-Pesa STK Push
      const ref = `TKT-${sale.id.slice(0, 8).toUpperCase()}`;
      const { data: stkData, error: stkError } = await supabase.functions.invoke("mpesa-stk-push", {
        body: {
          phone: form.phone,
          amount: totalPrice,
          reference: ref,
          paymentType: "ticket",
          ticketSaleId: sale.id,
        },
      });

      if (stkError) throw stkError;
      if (stkData?.error) throw new Error(stkData.error);

      setPurchaseStatus("pending");
      toast({ title: "STK Push sent! Check your phone to complete payment." });

      // Poll for status
      let attempts = 0;
      const interval = setInterval(async () => {
        attempts++;
        try {
          const { data } = await supabase.functions.invoke("check-payment", {
            body: { paymentId: stkData.paymentId },
          });
          if (data?.status === "completed") {
            clearInterval(interval);
            setPurchaseStatus("completed");
            toast({ title: "Ticket purchased! 🎉" });
          } else if (data?.status === "failed") {
            clearInterval(interval);
            setPurchaseStatus("failed");
            toast({ title: data.result_description || "Payment failed", variant: "destructive" });
          }
        } catch { /* ignore */ }
        if (attempts >= 30) clearInterval(interval);
      }, 3000);
    } catch (err: any) {
      console.error(err);
      setPurchaseStatus("failed");
      toast({ title: err.message || "Purchase failed", variant: "destructive" });
    }
  };

  const closeDialog = () => {
    setSelectedEvent(null);
    setPurchaseStatus("idle");
  };

  return (
    <div>
      <section className="bg-foreground text-primary-foreground py-16 md:py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.3em] text-primary">Upcoming</p>
            <h1 className="font-display text-4xl font-bold md:text-5xl">Events & Tickets</h1>
            <p className="mt-4 text-primary-foreground/70">Don't miss out on exclusive events, concerts, and experiences.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-12">
        <div className="container">
          {isLoading ? (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <EventCardSkeleton key={i} index={i} />
              ))}
            </div>
          ) : !events?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-muted p-4"><Ticket className="h-8 w-8 text-muted-foreground" /></div>
              <h2 className="font-display text-2xl font-semibold">No Upcoming Events</h2>
              <p className="mt-2 text-muted-foreground">We're planning some amazing events. Stay tuned!</p>
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {events.map((ev, i) => {
                const tickets = getEventTickets(ev.id);
                const lowestPrice = tickets.length > 0 ? Math.min(...tickets.map((t) => t.price)) : null;
                const hasAvailability = tickets.some((t) => t.quantity_available - t.quantity_sold > 0);
                return (
                  <motion.div key={ev.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    className="overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-lg"
                  >
                    <div className="aspect-video overflow-hidden bg-muted">
                      {ev.image_url ? (
                        <img src={ev.image_url} alt={ev.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center"><CalendarDays className="h-12 w-12 text-muted-foreground/30" /></div>
                      )}
                    </div>
                    <div className="p-5 space-y-3">
                      <h3 className="font-display text-xl font-bold">{ev.name}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarDays className="h-4 w-4" />
                        {format(new Date(ev.event_date), "MMM d, yyyy · h:mm a")}
                      </div>
                      {ev.venue && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />{ev.venue}
                        </div>
                      )}
                      {ev.description && <p className="line-clamp-3 text-sm text-muted-foreground">{ev.description}</p>}
                      {tickets.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {tickets.map((tt) => (
                            <Badge key={tt.id} variant="secondary" className="text-xs">
                              {tt.name}: KES {tt.price.toLocaleString()} ({tt.quantity_available - tt.quantity_sold} left)
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2">
                        {lowestPrice !== null && (
                          <p className="text-lg font-bold text-primary">From KES {lowestPrice.toLocaleString()}</p>
                        )}
                        {hasAvailability && (
                          <Button size="sm" onClick={() => openPurchase(ev)}>
                            <Ticket className="mr-1 h-4 w-4" /> Buy Ticket
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Ticket Purchase Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {purchaseStatus === "completed" ? "Ticket Confirmed!" : purchaseStatus === "failed" ? "Payment Failed" : `Buy Tickets – ${selectedEvent?.name}`}
            </DialogTitle>
          </DialogHeader>

          {purchaseStatus === "completed" ? (
            <div className="py-8 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-primary mb-3" />
              <p className="text-muted-foreground">Your ticket has been confirmed. Check your phone for details.</p>
              <Button className="mt-4" onClick={closeDialog}>Done</Button>
            </div>
          ) : purchaseStatus === "failed" ? (
            <div className="py-8 text-center">
              <XCircle className="mx-auto h-12 w-12 text-destructive mb-3" />
              <p className="text-muted-foreground">Payment was not completed.</p>
              <Button className="mt-4" onClick={() => setPurchaseStatus("form")}>Try Again</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedEvent && getEventTickets(selectedEvent.id).length > 0 && (
                <div className="space-y-2">
                  <Label>Ticket Type *</Label>
                  <Select value={selectedTicketType} onValueChange={setSelectedTicketType}>
                    <SelectTrigger><SelectValue placeholder="Select ticket type" /></SelectTrigger>
                    <SelectContent>
                      {getEventTickets(selectedEvent.id).map((tt) => (
                        <SelectItem key={tt.id} value={tt.id} disabled={tt.quantity_available - tt.quantity_sold <= 0}>
                          {tt.name} – KES {tt.price.toLocaleString()} ({tt.quantity_available - tt.quantity_sold} left)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input type="number" min={1} max={Math.min(available, 10)} value={quantity} onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} />
              </div>
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input placeholder="John Doe" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Phone Number (M-Pesa) *</Label>
                <Input placeholder="0712345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Email (optional)</Label>
                <Input type="email" placeholder="john@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              {selectedTT && (
                <div className="rounded-md bg-muted p-3 text-center">
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold text-primary">KES {totalPrice.toLocaleString()}</p>
                </div>
              )}
              <Button className="w-full" size="lg" onClick={handlePurchase} disabled={purchaseStatus === "submitting" || purchaseStatus === "pending"}>
                {(purchaseStatus === "submitting" || purchaseStatus === "pending") && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {purchaseStatus === "pending" ? "Waiting for M-Pesa..." : purchaseStatus === "submitting" ? "Processing..." : `Pay KES ${totalPrice.toLocaleString()} via M-Pesa`}
              </Button>
              {purchaseStatus === "pending" && (
                <p className="text-center text-sm text-muted-foreground">Check your phone for the M-Pesa prompt.</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Tickets;
