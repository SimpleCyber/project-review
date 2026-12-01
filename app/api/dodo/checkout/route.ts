import { NextRequest, NextResponse } from "next/server";
import DodoPayments from "dodopayments";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.DODO_PAYMENTS_API_KEY;
    const productId = process.env.DODO_PRODUCT_ID;
    const environment =
      process.env.DODO_ENVIRONMENT === "test_mode" ? "test_mode" : "live_mode";

    if (!apiKey || !productId) {
      return NextResponse.json(
        { error: "Dodo Payments configuration is missing on the server." },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const email =
      typeof body?.email === "string" && body.email.trim()
        ? body.email.trim()
        : undefined;
    const name =
      typeof body?.name === "string" && body.name.trim()
        ? body.name.trim()
        : undefined;

    const origin =
      req.headers.get("origin") ||
      req.nextUrl.origin ||
      "http://localhost:3000";

    const client = new DodoPayments({
      bearerToken: apiKey,
      environment,
    });

    const session = await client.checkoutSessions.create({
      product_cart: [
        {
          product_id: productId,
          quantity: 1,
        },
      ],
      ...(email
        ? {
            customer: {
              email,
              ...(name ? { name } : {}),
            },
          }
        : {}),
      return_url: `${origin}/checkout/success`,
    });

    return NextResponse.json({
      checkout_url: session.checkout_url,
      session_id: session.session_id,
    });
  } catch (err: unknown) {
    console.error("Dodo checkout error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to create checkout session.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
