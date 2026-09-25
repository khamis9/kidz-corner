import { createHmac, timingSafeEqual } from "node:crypto";
import type { Auth, LoginCredentials, Session } from "./types";
import { AuthNotConfiguredError } from "./types";
import { verifyPassword } from "./password";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getConfig(): { passwordHash: string; sessionSecret: string } {
  // Astro/Vite only expose non-PUBLIC_ env vars via import.meta.env in
  // server code (process.env isn't populated from .env the same way) —
  // see the note in local-auth.test.ts's setup.
  const passwordHash = import.meta.env.ADMIN_PASSWORD_HASH;
  const sessionSecret = import.meta.env.SESSION_SECRET;
  if (!passwordHash || !sessionSecret) {
    throw new AuthNotConfiguredError();
  }
  if (sessionSecret.length < 32) {
    // A too-short secret defeats the point of HMAC signing — treat it the
    // same as "not configured" rather than silently signing with a weak key.
    throw new AuthNotConfiguredError(
      "SESSION_SECRET is too short (needs to be at least 32 characters). Run `npm run admin:setup`.",
    );
  }
  return { passwordHash, sessionSecret };
}

function sign(payloadB64Url: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64Url).digest("base64url");
}

async function verifyLogin({ password }: LoginCredentials): Promise<Session | null> {
  const { passwordHash } = getConfig();

  if (!verifyPassword(password, passwordHash)) {
    return null;
  }

  return {
    userId: "admin",
    email: import.meta.env.ADMIN_EMAIL || undefined,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
}

async function createSessionToken(session: Session): Promise<string> {
  const { sessionSecret } = getConfig();
  const payloadB64Url = Buffer.from(JSON.stringify(session), "utf-8").toString("base64url");
  const signature = sign(payloadB64Url, sessionSecret);
  return `${payloadB64Url}.${signature}`;
}

async function readSession(token: string): Promise<Session | null> {
  let sessionSecret: string;
  try {
    ({ sessionSecret } = getConfig());
  } catch {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [payloadB64Url, signature] = parts;

  const expectedSignature = sign(payloadB64Url, sessionSecret);
  const actualBuf = Buffer.from(signature, "base64url");
  const expectedBuf = Buffer.from(expectedSignature, "base64url");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  let session: Session;
  try {
    const json = Buffer.from(payloadB64Url, "base64url").toString("utf-8");
    session = JSON.parse(json);
  } catch {
    return null;
  }

  if (
    typeof session !== "object" ||
    session === null ||
    typeof session.userId !== "string" ||
    typeof session.expiresAt !== "number"
  ) {
    return null;
  }

  if (session.expiresAt <= Date.now()) {
    return null;
  }

  return session;
}

export const localAuth: Auth = { verifyLogin, createSessionToken, readSession };
