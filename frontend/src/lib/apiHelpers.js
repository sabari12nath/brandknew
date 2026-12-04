import { NextResponse } from "next/server";
import { requireAdminSession } from "./adminAuth";

export function jsonOk(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function withAdmin(handler) {
  const session = await requireAdminSession();
  if (!session) {
    return jsonError("Unauthorized", 401);
  }
  return handler(session);
}
