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
    const { email, amount, reference, orderId, ticketSaleId } = await req.json();

    if (!email || !amount || !reference) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!paystackSecretKey) {
      return new Response(JSON.stringify({ error: "Paystack not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Initialize transaction with Paystack
    const initRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: Math.ceil(amount * 100), // Paystack uses cents
        reference,
        metadata: {
          orderId: orderId || null,
          ticketSaleId: ticketSaleId || null,
        },
      }),
    });

    const initData = await initRes.json();

    if (!initData.status) {
      return new Response(JSON.stringify({ error: initData.message || "Transaction initialization failed" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save payment record
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert({
        phone_number: email, // Store email for Paystack
        amount: Math.ceil(amount),
        reference,
        payment_type: "paystack",
        mpesa_checkout_request_id: initData.data.reference, // Reuse field for Paystack reference
        linked_order_id: orderId || null,
        linked_ticket_sale_id: ticketSaleId || null,
        status: "pending",
      })
      .select()
      .single();

    if (paymentError) {
      console.error("Payment insert error:", paymentError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        authorizationUrl: initData.data.authorization_url,
        accessCode: initData.data.access_code,
        reference: initData.data.reference,
        paymentId: payment?.id,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Paystack initialize error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
