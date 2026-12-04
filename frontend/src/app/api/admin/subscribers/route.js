import { mutateDb, readDb } from "../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    return jsonOk({ subscribers: db.subscribers });
  });
}

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const body = await request.json();
      const email = String(body.email || "").trim().toLowerCase();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonError("Valid email address is required.", 400);
      }

      const result = await mutateDb((db) => {
        const existing = db.subscribers.find(
          (s) => s.email.toLowerCase() === email
        );
        if (existing) {
          return { duplicate: true };
        }

        const nextId =
          db.subscribers.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

        const created = {
          id: nextId,
          email,
          status: "active",
          subscribedAt: new Date().toISOString()
        };

        db.subscribers.unshift(created);
        return { subscriber: created };
      });

      if (result.duplicate) {
        return jsonError("Subscriber already exists.", 409);
      }

      return jsonOk({ subscriber: result.subscriber }, 201);
    } catch {
      return jsonError("Invalid subscriber payload.", 400);
    }
  });
}
