import { mutateDb } from "../../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../../lib/apiHelpers";

export async function PATCH(request, context) {
  return withAdmin(async () => {
    try {
      const { id } = await context.params;
      const numericId = Number(id);
      const body = await request.json();

      const updated = await mutateDb((db) => {
        const index = db.messages.findIndex((item) => Number(item.id) === numericId);
        if (index === -1) return null;

        const current = db.messages[index];
        const status = ["unread", "read", "replied", "archived"].includes(
          body.status
        )
          ? body.status
          : current.status;

        const next = { ...current, status };
        db.messages[index] = next;
        return next;
      });

      if (!updated) {
        return jsonError("Message not found.", 404);
      }

      return jsonOk({ message: updated });
    } catch {
      return jsonError("Invalid message update.", 400);
    }
  });
}

export async function DELETE(_request, context) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const numericId = Number(id);

    const removed = await mutateDb((db) => {
      const before = db.messages.length;
      db.messages = db.messages.filter((item) => Number(item.id) !== numericId);
      return db.messages.length < before;
    });

    if (!removed) {
      return jsonError("Message not found.", 404);
    }

    return jsonOk({ deleted: true });
  });
}
