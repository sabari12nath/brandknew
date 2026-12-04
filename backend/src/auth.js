import crypto from "crypto";

export const ADMIN_COOKIE_NAME = "brandknew_admin_session";

function getAdminConfig() {
  return {
    email: process.env.ADMIN_EMAIL || "admin@brandknew.com",
    password: process.env.ADMIN_PASSWORD || "brandknew2026",
    secret:
      process.env.ADMIN_SESSION_SECRET || "brandknew-local-admin-secret-key"
  };
}

export function validateAdminCredentials(email, password) {
  const cfg = getAdminConfig();
  return (
    String(email || "").trim().toLowerCase() === cfg.email.trim().toLowerCase() &&
    String(password || "") === cfg.password
  );
}

export function createAdminSessionToken(email) {
  const { secret } = getAdminConfig();
  const payload = {
    email: String(email).trim().toLowerCase(),
    role: "admin",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const { secret } = getAdminConfig();
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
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

export function getSessionFromRequest(req) {
  const cookieToken = req.cookies?.[ADMIN_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  return verifyAdminSessionToken(cookieToken || bearerToken);
}

export function requireAdmin(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.admin = session;
  return next();
}
