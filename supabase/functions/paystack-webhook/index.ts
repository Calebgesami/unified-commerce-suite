import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const paystackSignature = req.headers.get("x-paystack-signature");

    // Verify webhook signature
    const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!paystackSecretKey) {
      return new Response(JSON.stringify({ success: false }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify signature using HMAC SHA512
    const encoder = new TextEncoder();
    const hmac = await crypto.subtle.sign(
      "HMAC",
      await crypto.subtle.importKey(
        "raw",
        encoder.encode(paystackSecretKey),
        { name: "HMAC", hash: "SHA-512" },
        false,
        ["sign"]
      ),
      encoder.encode(JSON.stringify(body))
    );

    const hash = Array.from(new Uint8Array(hmac))
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");

    if (hash !== paystackSignature) {
      console.error("Invalid Paystack signature");
      return new Response(JSON.stringify({ success: false }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (body.event !== "charge.success") {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const transaction = body.data;
    const reference = transaction.reference;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find the payment
    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .single();

    if (!payment) {
      console.error("Payment not found for reference:", reference);
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Already processed (idempotency)
    if (payment.status !== "pending") {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update payment
    await supabase.from("payments").update({
      status: "completed",
      result_code: "0",
      result_description: "Charge successful",
      mpesa_receipt_number: transaction.id.toString(),
    }).eq("id", payment.id);

    // Update linked order or ticket sale
    if (payment.linked_order_id) {
      await supabase.from("orders").update({
        status: "confirmed",
        payment_id: payment.id,
      }).eq("id", payment.linked_order_id);
    }

    if (payment.linked_ticket_sale_id) {
      await supabase.from("ticket_sales").update({
        status: "confirmed",
        payment_id: payment.id,
      }).eq("id", payment.linked_ticket_sale_id);

      // Update ticket quantity sold
      const { data: sale } = await supabase
        .from("ticket_sales")
        .select("ticket_type_id, quantity")
        .eq("id", payment.linked_ticket_sale_id)
        .single();

      if (sale) {
        const { data: ticketType } = await supabase
          .from("ticket_types")
          .select("quantity_sold")
          .eq("id", sale.ticket_type_id)
          .single();

        if (ticketType) {
          await supabase.from("ticket_types").update({
            quantity_sold: ticketType.quantity_sold + sale.quantity,
          }).eq("id", sale.ticket_type_id);
        }
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Paystack webhook error:", err);
    return new Response(JSON.stringify({ success: false }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
