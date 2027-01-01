import { mutateDb } from "../../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../../lib/apiHelpers";

export async function PATCH(request, context) {
  return withAdmin(async () => {
    try {
      const { id } = await context.params;
      const numericId = Number(id);
      const body = await request.json();

      const updated = await mutateDb((db) => {
        const index = db.subscribers.findIndex((item) => Number(item.id) === numericId);
        if (index === -1) return null;

        const current = db.subscribers[index];
        const nextStatus =
          body.status === "unsubscribed" ? "unsubscribed" : "active";

        const next = { ...current, status: nextStatus };
        db.subscribers[index] = next;
        return next;
      });

      if (!updated) {
        return jsonError("Subscriber not found.", 404);
      }

      return jsonOk({ subscriber: updated });
    } catch {
      return jsonError("Invalid subscriber update.", 400);
    }
  });
}

export async function DELETE(_request, context) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const numericId = Number(id);

    const removed = await mutateDb((db) => {
      const before = db.subscribers.length;
      db.subscribers = db.subscribers.filter((item) => Number(item.id) !== numericId);
      return db.subscribers.length < before;
    });

    if (!removed) {
      return jsonError("Subscriber not found.", 404);
    }

    return jsonOk({ deleted: true });
  });
}
