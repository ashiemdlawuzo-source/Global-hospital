const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

const PI_API_BASE = "https://api.minepi.com/v2";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { paymentId, action, txid, memo, metadata } = body;
    console.log(`[pi-approval] request action=${action ?? "approve"} paymentId=${paymentId}`);

    if (!paymentId) {
      console.error("[pi-approval] rejected: paymentId missing");
      return new Response(JSON.stringify({ error: "paymentId is required" }), { status: 400, headers: jsonHeaders });
    }

    const apiKey = Deno.env.get("PI_API_KEY") || Deno.env.get("VITE_PI_API_KEY") || "";
    if (!apiKey) {
      console.error("[pi-approval] PI_API_KEY is not set in function secrets");
      return new Response(JSON.stringify({ error: "PI_API_KEY not configured on server" }), { status: 500, headers: jsonHeaders });
    }

    const effectiveAction = action ?? "approve";

    // First, fetch the current payment to check its status
    const getRes = await fetch(`${PI_API_BASE}/payments/${paymentId}`, {
      headers: { "Authorization": `Key ${apiKey}` },
    });
    let existingPayment: { status?: Record<string, boolean>; transaction?: null | { txid: string; verified: boolean } } | null = null;
    if (getRes.ok) {
      existingPayment = await getRes.json();
      console.log(`[pi-approval] fetched payment ${paymentId}:`, JSON.stringify(existingPayment));
    } else {
      console.warn(`[pi-approval] could not fetch payment ${paymentId}: status=${getRes.status}`);
    }

    // If already in the target state, short-circuit success
    if (existingPayment?.status) {
      if (effectiveAction === "approve" && existingPayment.status.developer_approved) {
        console.log(`[pi-approval] payment ${paymentId} already approved, returning success`);
        return new Response(JSON.stringify(existingPayment), { status: 200, headers: jsonHeaders });
      }
      if (effectiveAction === "complete" && existingPayment.status.developer_completed) {
        console.log(`[pi-approval] payment ${paymentId} already completed, returning success`);
        return new Response(JSON.stringify(existingPayment), { status: 200, headers: jsonHeaders });
      }
    }

    let piUrl: string;
    let reqBody: string;

    if (effectiveAction === "approve") {
      piUrl = `${PI_API_BASE}/payments/${paymentId}/approve`;
      reqBody = JSON.stringify({});
    } else if (effectiveAction === "complete") {
      piUrl = `${PI_API_BASE}/payments/${paymentId}/complete`;
      reqBody = JSON.stringify({ txid, memo, metadata });
    } else {
      console.error(`[pi-approval] unknown action: ${effectiveAction}`);
      return new Response(JSON.stringify({ error: `Unknown action: ${effectiveAction}` }), { status: 400, headers: jsonHeaders });
    }

    const piResponse = await fetch(piUrl, {
      method: "POST",
      headers: {
        "Authorization": `Key ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: reqBody,
    });

    const piData = await piResponse.text();

    // Pi API returns 400 with "already_approved" or "already_completed" if the
    // action was already performed (e.g. after a page reload or retry). In that
    // case, the payment is in the desired state — return success instead of 502.
    if (!piResponse.ok) {
      const isAlreadyDone =
        piResponse.status === 400 &&
        (piData.includes("already_approved") || piData.includes("already_completed"));

      if (isAlreadyDone) {
        console.log(`[pi-approval] Pi API returned already_done for ${paymentId}, treating as success: ${piData}`);
        // Return the payment data we fetched earlier, or a minimal success object
        const successData = existingPayment ?? { identifier: paymentId, alreadyDone: true };
        return new Response(JSON.stringify(successData), { status: 200, headers: jsonHeaders });
      }

      console.error(`[pi-approval] Pi API ${effectiveAction} failed for ${paymentId}: status=${piResponse.status} body=${piData}`);
      return new Response(
        JSON.stringify({ error: `Pi API returned ${piResponse.status}`, piStatus: piResponse.status, piBody: piData }),
        { status: 502, headers: jsonHeaders },
      );
    }

    console.log(`[pi-approval] Pi API ${effectiveAction} succeeded for ${paymentId}: ${piData}`);
    return new Response(piData, { status: 200, headers: jsonHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    console.error("[pi-approval] unexpected error:", error);
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: jsonHeaders });
  }
});
