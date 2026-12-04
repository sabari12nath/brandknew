import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  validateAdminCredentials
} from "../../../../lib/adminAuth";
import { jsonError } from "../../../../lib/apiHelpers";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim();
    const password = String(body.password || "");

    if (!validateAdminCredentials(email, password)) {
      return jsonError("Invalid email or password.", 401);
    }

    const token = createAdminSessionToken(email);
    const response = NextResponse.json({
      authenticated: true,
      email: email.toLowerCase()
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7
    });

    return response;
  } catch {
    return jsonError("Invalid login request.", 400);
  }
}
