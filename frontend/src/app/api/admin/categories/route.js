import { mutateDb, readDb, slugify } from "../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    const categories = [...db.categories]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((cat) => ({
        ...cat,
        articleCount: db.articles.filter((a) => a.category === cat.name).length
      }));
    return jsonOk({ categories });
  });
}

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const body = await request.json();
      const name = String(body.name || "").trim();
      const description = String(body.description || "").trim();

      if (!name) {
        return jsonError("Category name is required.", 400);
      }

      const result = await mutateDb((db) => {
        const duplicate = db.categories.some(
          (c) => c.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) {
          return { duplicate: true };
        }

        const nextId =
          db.categories.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
        const maxOrder = db.categories.reduce(
          (max, item) => Math.max(max, Number(item.order) || 0),
          0
        );

        const created = {
          id: nextId,
          name,
          slug: slugify(name),
          description: description || `Curated stories on ${name.toLowerCase()}.`,
          order: body.order ? Number(body.order) : maxOrder + 1
        };

        db.categories.push(created);
        return { category: created };
      });

      if (result.duplicate) {
        return jsonError("A category with that name already exists.", 409);
      }

      return jsonOk({ category: result.category }, 201);
    } catch {
      return jsonError("Invalid category payload.", 400);
    }
  });
}
