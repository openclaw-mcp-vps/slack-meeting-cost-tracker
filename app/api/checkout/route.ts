import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ACCESS_COOKIE_NAME, createAccessCookieValue, hasPaidAccess } from "@/lib/auth";
import { hasPurchase, recordPurchase } from "@/lib/database";

const unlockSchema = z.object({
  email: z.string().email(),
});

function verifyStripeSignature(payload: string, stripeSignature: string, endpointSecret: string): boolean {
  const chunks = stripeSignature.split(",");
  const timestamp = chunks.find((chunk) => chunk.startsWith("t="))?.replace("t=", "");
  const signatures = chunks
    .filter((chunk) => chunk.startsWith("v1="))
    .map((chunk) => chunk.replace("v1=", ""));

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expected = createHmac("sha256", endpointSecret).update(signedPayload).digest("hex");

  return signatures.some((candidate) => {
    const expectedBuffer = Buffer.from(expected);
    const candidateBuffer = Buffer.from(candidate);

    if (expectedBuffer.length !== candidateBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, candidateBuffer);
  });
}

async function handleStripeWebhook(request: NextRequest): Promise<NextResponse> {
  const rawBody = await request.text();
  const stripeSignature = request.headers.get("stripe-signature");
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSignature || !endpointSecret) {
    return NextResponse.json({ received: false, message: "Missing Stripe signature or webhook secret." }, { status: 400 });
  }

  const isValid = verifyStripeSignature(rawBody, stripeSignature, endpointSecret);
  if (!isValid) {
    return NextResponse.json({ received: false, message: "Invalid Stripe signature." }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        customer_email?: string | null;
        customer_details?: { email?: string | null; name?: string | null };
        amount_total?: number | null;
        currency?: string | null;
        created?: number;
      };
    };
  };

  const eventType = event.type;
  if (eventType !== "checkout.session.completed" && eventType !== "checkout.session.async_payment_succeeded") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const session = event.data?.object;
  if (!session) {
    return NextResponse.json({ received: false, message: "Webhook payload is missing checkout session data." }, { status: 400 });
  }
  const email = session?.customer_email ?? session?.customer_details?.email;

  if (!email) {
    return NextResponse.json({ received: false, message: "Webhook does not contain customer email." }, { status: 400 });
  }

  await recordPurchase({
    email,
    customerName: session.customer_details?.name ?? null,
    sessionId: session.id ?? null,
    amountTotal: session.amount_total ?? null,
    currency: session.currency ?? null,
    purchasedAt: session.created ? new Date(session.created * 1000).toISOString() : undefined,
  });

  return NextResponse.json({ received: true });
}

export async function GET(request: NextRequest) {
  const cookieValue = request.cookies.get(ACCESS_COOKIE_NAME)?.value;

  return NextResponse.json({
    hasAccess: hasPaidAccess(cookieValue),
  });
}

export async function POST(request: NextRequest) {
  const stripeSignature = request.headers.get("stripe-signature");

  if (stripeSignature) {
    return handleStripeWebhook(request);
  }

  try {
    const payload = unlockSchema.parse(await request.json());
    const paid = await hasPurchase(payload.email);

    if (!paid) {
      return NextResponse.json(
        {
          granted: false,
          message:
            "No completed purchase found for this email yet. Complete checkout first, then retry unlock after Stripe webhook delivery.",
        },
        { status: 403 },
      );
    }

    const response = NextResponse.json({ granted: true });
    response.cookies.set({
      name: ACCESS_COOKIE_NAME,
      value: createAccessCookieValue(payload.email),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        granted: false,
        message: "Could not verify purchase.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ granted: false, signedOut: true });
  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
