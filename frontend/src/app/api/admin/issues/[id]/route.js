import { mutateDb } from "../../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../../lib/apiHelpers";

export async function PATCH(request, context) {
  return withAdmin(async () => {
    try {
      const { id } = await context.params;
      const numericId = Number(id);
      const body = await request.json();

      const updated = await mutateDb((db) => {
        const index = db.issues.findIndex((item) => Number(item.id) === numericId);
        if (index === -1) return null;

        const current = db.issues[index];
        if (body.featured === true) {
          db.issues.forEach((item) => {
            item.featured = false;
          });
          db.settings.featuredIssueLabel =
            body.issueNumber !== undefined
              ? String(body.issueNumber).trim()
              : current.issueNumber;
        }

        const next = {
          ...current,
          issueNumber:
            body.issueNumber !== undefined
              ? String(body.issueNumber).trim()
              : current.issueNumber,
          title:
            body.title !== undefined ? String(body.title).trim() : current.title,
          monthYear:
            body.monthYear !== undefined
              ? String(body.monthYear).trim()
              : current.monthYear,
          coverImage:
            body.coverImage !== undefined
              ? String(body.coverImage).trim() || current.coverImage
              : current.coverImage,
          flipbookUrl:
            body.flipbookUrl !== undefined
              ? String(body.flipbookUrl).trim()
              : current.flipbookUrl,
          pdfUrl:
            body.pdfUrl !== undefined
              ? String(body.pdfUrl).trim()
              : current.pdfUrl || "",
          description:
            body.description !== undefined
              ? String(body.description).trim()
              : current.description,
          status:
            body.status && ["published", "draft"].includes(body.status)
              ? body.status
              : current.status,
          featured:
            body.featured !== undefined ? Boolean(body.featured) : current.featured
        };

        db.issues[index] = next;
        return next;
      });

      if (!updated) {
        return jsonError("Issue not found.", 404);
      }

      return jsonOk({ issue: updated });
    } catch {
      return jsonError("Invalid issue update payload.", 400);
    }
  });
}

export async function DELETE(_request, context) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const numericId = Number(id);

    const removed = await mutateDb((db) => {
      const before = db.issues.length;
      db.issues = db.issues.filter((item) => Number(item.id) !== numericId);
      db.articles.forEach((article) => {
        if (Number(article.issueId) === numericId) {
          article.issueId = null;
        }
      });
      return db.issues.length < before;
    });

    if (!removed) {
      return jsonError("Issue not found.", 404);
    }

    return jsonOk({ deleted: true });
  });
}
