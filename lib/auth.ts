import { createHmac, timingSafeEqual } from "crypto";

export const ACCESS_COOKIE_NAME = "smt_paid_access";
const ACCESS_TTL_SECONDS = 60 * 60 * 24 * 30;

function getSigningSecret(): string {
  const secret =
    process.env.STRIPE_WEBHOOK_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  if (!secret) {
    throw new Error("Missing signing secret. Set STRIPE_WEBHOOK_SECRET or NEXTAUTH_SECRET.");
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSigningSecret()).update(value).digest("hex");
}

function base64Url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function createAccessCookieValue(email: string): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expiresAt = nowSeconds + ACCESS_TTL_SECONDS;
  const payload = `${email.toLowerCase()}|${expiresAt}`;
  const payloadEncoded = base64Url(payload);
  const signature = sign(payloadEncoded);

  return `${payloadEncoded}.${signature}`;
}

export function parseAccessCookieValue(cookieValue: string | undefined): { email: string; expiresAt: number } | null {
  if (!cookieValue) {
    return null;
  }

  const [payloadEncoded, providedSignature] = cookieValue.split(".");

  if (!payloadEncoded || !providedSignature) {
    return null;
  }

  const expectedSignature = sign(payloadEncoded);

  const providedBuffer = Buffer.from(providedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) {
    return null;
  }

  const decoded = fromBase64Url(payloadEncoded);
  const [email, expiresAtRaw] = decoded.split("|");
  const expiresAt = Number(expiresAtRaw);

  if (!email || !Number.isFinite(expiresAt)) {
    return null;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (expiresAt <= nowSeconds) {
    return null;
  }

  return {
    email,
    expiresAt,
  };
}

export function hasPaidAccess(cookieValue: string | undefined): boolean {
  return parseAccessCookieValue(cookieValue) !== null;
}
