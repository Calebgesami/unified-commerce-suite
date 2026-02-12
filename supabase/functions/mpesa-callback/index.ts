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
    console.log("M-Pesa callback received:", JSON.stringify(body));

    const callback = body.Body?.stkCallback;
    if (!callback) {
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const checkoutRequestId = callback.CheckoutRequestID;
    const resultCode = String(callback.ResultCode);
    const resultDesc = callback.ResultDesc;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find the payment
    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("mpesa_checkout_request_id", checkoutRequestId)
      .single();

    if (!payment) {
      console.error("Payment not found for checkout:", checkoutRequestId);
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Already processed (idempotency)
    if (payment.status !== "pending") {
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Already processed" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    let mpesaReceipt: string | null = null;
    if (resultCode === "0" && callback.CallbackMetadata?.Item) {
      const items = callback.CallbackMetadata.Item;
      const receiptItem = items.find((i: { Name: string }) => i.Name === "MpesaReceiptNumber");
      mpesaReceipt = receiptItem?.Value || null;
    }

    const newStatus = resultCode === "0" ? "completed" : "failed";

    // Update payment
    await supabase.from("payments").update({
      status: newStatus,
      result_code: resultCode,
      result_description: resultDesc,
      mpesa_receipt_number: mpesaReceipt,
    }).eq("id", payment.id);

    // Update linked order or ticket sale
    if (newStatus === "completed") {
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
    } else {
      if (payment.linked_order_id) {
        await supabase.from("orders").update({ status: "failed" }).eq("id", payment.linked_order_id);
      }
      if (payment.linked_ticket_sale_id) {
        await supabase.from("ticket_sales").update({ status: "failed" }).eq("id", payment.linked_ticket_sale_id);
      }
    }

    return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Callback error:", err);
    return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
      headers: { "Content-Type": "application/json" },
    });
  }
});
