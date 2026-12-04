import { computeReadTime, mutateDb, slugify } from "../../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../../lib/apiHelpers";

export async function PATCH(request, context) {
  return withAdmin(async () => {
    try {
      const { id } = await context.params;
      const numericId = Number(id);
      const body = await request.json();

      const updated = await mutateDb((db) => {
        const index = db.articles.findIndex(
          (item) => Number(item.id) === numericId || String(item.id) === String(id)
        );
        if (index === -1) return null;

        const current = db.articles[index];
        const nextTitle =
          body.title !== undefined ? String(body.title).trim() : current.title;

        let nextSlug = current.slug;
        if (body.slug !== undefined && String(body.slug).trim()) {
          const candidate = slugify(body.slug);
          const duplicate = db.articles.some(
            (item, i) => i !== index && item.slug === candidate
          );
          if (candidate && !duplicate) {
            nextSlug = candidate;
          }
        }

        let nextContent = current.content;
        if (body.content !== undefined) {
          nextContent = Array.isArray(body.content)
            ? body.content.map((p) => String(p).trim()).filter(Boolean)
            : String(body.content)
                .split(/\n\s*\n/)
                .map((p) => p.trim())
                .filter(Boolean);
        }

        if (body.featured === true) {
          db.articles.forEach((item) => {
            item.featured = false;
          });
        }

        const nextTags =
          body.tags !== undefined
            ? Array.isArray(body.tags)
              ? body.tags.map((t) => String(t).trim()).filter(Boolean)
              : String(body.tags)
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
            : current.tags || [];

        const next = {
          ...current,
          title: nextTitle || current.title,
          slug: nextSlug,
          excerpt:
            body.excerpt !== undefined
              ? String(body.excerpt).trim()
              : current.excerpt,
          author:
            body.author !== undefined
              ? String(body.author).trim()
              : current.author,
          category:
            body.category !== undefined
              ? String(body.category).trim()
              : current.category,
          image:
            body.image !== undefined
              ? String(body.image).trim() || current.image
              : current.image,
          content: nextContent.length > 0 ? nextContent : current.content,
          readTime:
            body.content !== undefined
              ? computeReadTime(nextContent)
              : current.readTime,
          date:
            body.date !== undefined ? String(body.date).trim() : current.date,
          status:
            body.status && ["published", "draft", "archived"].includes(body.status)
              ? body.status
              : current.status || "published",
          featured:
            body.featured !== undefined ? Boolean(body.featured) : current.featured,
          issueId:
            body.issueId !== undefined
              ? body.issueId
                ? Number(body.issueId)
                : null
              : current.issueId ?? null,
          pdfUrl:
            body.pdfUrl !== undefined
              ? String(body.pdfUrl).trim()
              : current.pdfUrl || "",
          tags: nextTags,
          updatedAt: new Date().toISOString()
        };

        db.articles[index] = next;
        return next;
      });

      if (!updated) {
        return jsonError("Article not found.", 404);
      }

      return jsonOk({ article: updated });
    } catch {
      return jsonError("Invalid update payload.", 400);
    }
  });
}

export async function DELETE(_request, context) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const numericId = Number(id);

    const removed = await mutateDb((db) => {
      const before = db.articles.length;
      db.articles = db.articles.filter(
        (item) => Number(item.id) !== numericId && String(item.id) !== String(id)
      );
      return db.articles.length < before;
    });

    if (!removed) {
      return jsonError("Article not found.", 404);
    }

    return jsonOk({ deleted: true });
  });
}
