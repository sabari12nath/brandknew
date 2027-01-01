import { mutateDb, slugify } from "../../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../../lib/apiHelpers";

export async function PATCH(request, context) {
  return withAdmin(async () => {
    try {
      const { id } = await context.params;
      const numericId = Number(id);
      const body = await request.json();

      const updated = await mutateDb((db) => {
        const index = db.categories.findIndex((item) => Number(item.id) === numericId);
        if (index === -1) return null;

        const current = db.categories[index];
        const nextName =
          body.name !== undefined ? String(body.name).trim() : current.name;

        if (nextName && nextName !== current.name) {
          db.articles.forEach((article) => {
            if (article.category === current.name) {
              article.category = nextName;
            }
          });
        }

        const next = {
          ...current,
          name: nextName || current.name,
          slug: slugify(nextName || current.name),
          description:
            body.description !== undefined
              ? String(body.description).trim()
              : current.description,
          order:
            body.order !== undefined ? Number(body.order) : current.order
        };

        db.categories[index] = next;
        return next;
      });

      if (!updated) {
        return jsonError("Category not found.", 404);
      }

      return jsonOk({ category: updated });
    } catch {
      return jsonError("Invalid category update.", 400);
    }
  });
}

export async function DELETE(_request, context) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const numericId = Number(id);

    const removed = await mutateDb((db) => {
      const before = db.categories.length;
      db.categories = db.categories.filter((item) => Number(item.id) !== numericId);
      return db.categories.length < before;
    });

    if (!removed) {
      return jsonError("Category not found.", 404);
    }

    return jsonOk({ deleted: true });
  });
}
