import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

type PaymentStatus = "idle" | "submitting" | "pending" | "completed" | "failed";
type PaymentMethod = "mpesa" | "paystack";

declare global {
  interface Window {
    PaystackPop: {
      setup(config: {
        key: string;
        email: string;
        amount: number;
        ref: string;
        onClose(): void;
        onSuccess(response: { reference: string }): void;
      }): { openIframe(): void };
    };
  }
}

const Checkout = () => {
  const { items, totalAmount, clearCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [status, setStatus] = useState<PaymentStatus>("idle");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("mpesa");

  useEffect(() => {
    if (!items.length) {
      navigate("/cart");
    }
  }, [items.length, navigate]);

  if (!items.length) {
    return null;
  }

  const handleCheckout = async () => {
    if (!form.name || !form.phone) {
      toast({ title: "Please fill in your name and phone number", variant: "destructive" });
      return;
    }

    setStatus("submitting");
    try {
      // Create order
      const { data: order, error: orderError } = await supabase.from("orders").insert({
        customer_name: form.name,
        customer_phone: form.phone,
        customer_email: form.email || null,
        delivery_address: form.address || null,
        total_amount: totalAmount,
        status: "pending",
      }).select().single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.product.price,
        variant_id: item.variantId || null,
      }));

      const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
      if (itemsError) throw itemsError;

      if (paymentMethod === "mpesa") {
        // M-Pesa STK Push
        const ref = `ORD-${order.id.slice(0, 8).toUpperCase()}`;
        const { data: stkData, error: stkError } = await supabase.functions.invoke("mpesa-stk-push", {
          body: {
            phone: form.phone,
            amount: totalAmount,
            reference: ref,
            paymentType: "order",
            orderId: order.id,
          },
        });

        if (stkError) throw stkError;
        if (stkData?.error) throw new Error(stkData.error);

        setPaymentId(stkData.paymentId);
        setStatus("pending");
        toast({ title: "STK Push sent! Check your phone to complete payment." });
        pollPayment(stkData.paymentId);
      } else {
        // Paystack Popup
        const ref = `ORD-${order.id.slice(0, 8).toUpperCase()}`;
        const { data: paystackData, error: paystackError } = await supabase.functions.invoke("paystack-initialize", {
          body: {
            email: form.email || form.phone,
            amount: totalAmount,
            reference: ref,
            orderId: order.id,
          },
        });

        if (paystackError) throw paystackError;
        if (paystackData?.error) throw new Error(paystackData.error);

        setPaymentId(paystackData.paymentId);
        setStatus("pending");

        // Load Paystack script and open popup
        const script = document.createElement("script");
        script.src = "https://js.paystack.co/v1/inline.js";
        script.onload = () => {
          if (window.PaystackPop) {
            const handler = window.PaystackPop.setup({
              key: "pk_live_1bb3e67097b2f127a485fcfcc71f173886228de4",
              email: form.email || form.phone,
              amount: totalAmount * 100,
              ref: paystackData.reference,
              onClose: () => {
                setStatus("idle");
                toast({ title: "Payment cancelled", variant: "destructive" });
              },
              onSuccess: (response) => {
                toast({ title: "Payment successful! Verifying..." });
                verifyPaystackPayment(response.reference);
              },
            });
            handler.openIframe();
          }
        };
        document.body.appendChild(script);
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      setStatus("failed");
      toast({ title: err.message || "Checkout failed", variant: "destructive" });
    }
  };

  const verifyPaystackPayment = async (reference: string) => {
    try {
      const { data } = await supabase.functions.invoke("paystack-verify", {
        body: { reference },
      });

      if (data?.status === "completed") {
        setStatus("completed");
        clearCart();
        toast({ title: "Payment verified! 🎉" });
      } else {
        setStatus("failed");
        toast({ title: "Payment could not be verified", variant: "destructive" });
      }
    } catch (err) {
      console.error("Verification error:", err);
      setStatus("idle");
      toast({ title: "Verification failed, please try again", variant: "destructive" });
    }
  };

  const pollPayment = async (pid: string) => {
    let attempts = 0;
    const maxAttempts = 30;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const { data } = await supabase.functions.invoke("check-payment", {
          body: { paymentId: pid },
        });
        if (data?.status === "completed") {
          clearInterval(interval);
          setStatus("completed");
          clearCart();
          toast({ title: "Payment successful! 🎉" });
        } else if (data?.status === "failed") {
          clearInterval(interval);
          setStatus("failed");
          toast({ title: data.result_description || "Payment failed", variant: "destructive" });
        }
      } catch { /* ignore polling errors */ }
      if (attempts >= maxAttempts) {
        clearInterval(interval);
        if (status === "pending") {
          toast({ title: "Payment is still being processed. We'll update you shortly." });
        }
      }
    }, 3000);
  };

  if (status === "completed") {
    return (
      <div className="container py-20 text-center">
        <CheckCircle className="mx-auto h-16 w-16 text-primary mb-4" />
        <h1 className="font-display text-3xl font-bold mb-2">Order Confirmed!</h1>
        <p className="text-muted-foreground mb-6">Thank you for your purchase. You'll receive a confirmation shortly.</p>
        <Button onClick={() => navigate("/shop")}>Continue Shopping</Button>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="container py-20 text-center">
        <XCircle className="mx-auto h-16 w-16 text-destructive mb-4" />
        <h1 className="font-display text-3xl font-bold mb-2">Payment Failed</h1>
        <p className="text-muted-foreground mb-6">The payment was not completed. Please try again.</p>
        <Button onClick={() => setStatus("idle")}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <h1 className="font-display text-3xl font-bold mb-8">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-lg border bg-card p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Your Details</h2>
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input id="name" placeholder="Caleb Teka" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number (M-Pesa) *</Label>
              <Input id="phone" placeholder="0712345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email (optional)</Label>
              <Input id="email" type="email" placeholder="yourgmail.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
             <div className="space-y-2">
               <Label htmlFor="address">Delivery Address (optional)</Label>
               <Textarea id="address" placeholder="Your delivery address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
             </div>
             <div className="space-y-3">
               <Label>Payment Method</Label>
               <div className="flex gap-3">
                 <button
                   onClick={() => setPaymentMethod("mpesa")}
                   className={`flex-1 px-4 py-2 rounded-lg border-2 font-medium transition ${
                     paymentMethod === "mpesa"
                       ? "border-primary bg-primary/10 text-primary"
                       : "border-border text-muted-foreground hover:border-primary"
                   }`}
                 >
                   M-Pesa
                 </button>
                 <button
                   onClick={() => setPaymentMethod("paystack")}
                   className={`flex-1 px-4 py-2 rounded-lg border-2 font-medium transition ${
                     paymentMethod === "paystack"
                       ? "border-primary bg-primary/10 text-primary"
                       : "border-border text-muted-foreground hover:border-primary"
                   }`}
                 >
                   Paystack
                 </button>
               </div>
             </div>
           </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border bg-card p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Order Summary</h2>
            <div className="space-y-2 text-sm">
              {items.map((item) => (
                <div key={item.product.id} className="flex justify-between">
                  <span className="text-muted-foreground">{item.product.name} x{item.quantity}</span>
                  <span>KES {(item.product.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="border-t pt-4 flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">KES {totalAmount.toLocaleString()}</span>
            </div>
            <Button className="w-full" size="lg" onClick={handleCheckout} disabled={status !== "idle"}>
              {status === "submitting" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {status === "pending" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {status === "pending" ? (paymentMethod === "mpesa" ? "Waiting for M-Pesa..." : "Processing payment...") : status === "submitting" ? "Processing..." : `Pay KES ${totalAmount.toLocaleString()} via ${paymentMethod === "mpesa" ? "M-Pesa" : "Paystack"}`}
            </Button>
            {status === "pending" && paymentMethod === "mpesa" && (
              <p className="text-center text-sm text-muted-foreground">Check your phone for the M-Pesa prompt and enter your PIN to complete payment.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
