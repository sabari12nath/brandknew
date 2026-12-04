import { mutateDb } from "../../../lib/db";
import { jsonError, jsonOk } from "../../../lib/apiHelpers";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const subject = String(body.subject || "General enquiry").trim();
    const message = String(body.message || "").trim();

    if (!name || !email || !message) {
      return jsonError("Name, email, and message are required.", 400);
    }

    const saved = await mutateDb((db) => {
      const nextId =
        db.messages.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

      const entry = {
        id: nextId,
        name,
        email,
        subject,
        message,
        status: "unread",
        createdAt: new Date().toISOString()
      };

      db.messages.unshift(entry);
      return entry;
    });

    return jsonOk(
      {
        message: "Thank you. Your message has been received.",
        entry: saved
      },
      201
    );
  } catch {
    return jsonError("Unable to send message.", 400);
  }
}
