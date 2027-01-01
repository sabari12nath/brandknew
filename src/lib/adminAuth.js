import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "brandknew_admin_session";

const DEFAULT_ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || "admin@brandknew.com";
const DEFAULT_ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD || "brandknew2026";
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || "brandknew-local-admin-secret-key";

function signToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf-8");
  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    );
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function validateAdminCredentials(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const expectedEmail = DEFAULT_ADMIN_EMAIL.trim().toLowerCase();

  return (
    normalizedEmail === expectedEmail &&
    String(password || "") === DEFAULT_ADMIN_PASSWORD
  );
}

export function createAdminSessionToken(email) {
  return signToken({
    email: String(email).trim().toLowerCase(),
    role: "admin",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7
  });
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyToken(token);
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    return null;
  }
  return session;
}
