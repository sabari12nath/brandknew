import { mutateDb } from "../../../lib/db";
import { jsonError, jsonOk } from "../../../lib/apiHelpers";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonError("Please provide a valid email address.", 400);
    }

    const result = await mutateDb((db) => {
      const existing = db.subscribers.find(
        (sub) => sub.email.toLowerCase() === email
      );

      if (existing) {
        if (existing.status === "unsubscribed") {
          existing.status = "active";
          existing.subscribedAt = new Date().toISOString();
          return { reactivated: true, subscriber: existing };
        }
        return { alreadySubscribed: true, subscriber: existing };
      }

      const nextId =
        db.subscribers.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

      const subscriber = {
        id: nextId,
        email,
        status: "active",
        subscribedAt: new Date().toISOString()
      };

      db.subscribers.unshift(subscriber);
      return { alreadySubscribed: false, subscriber };
    });

    if (result.alreadySubscribed) {
      return jsonOk({
        alreadySubscribed: true,
        message: "You're already on our reading list."
      });
    }

    return jsonOk(
      {
        alreadySubscribed: false,
        message: "Thank you for subscribing!",
        subscriber: result.subscriber
      },
      201
    );
  } catch {
    return jsonError("Something went wrong. Please try again.", 400);
  }
}
