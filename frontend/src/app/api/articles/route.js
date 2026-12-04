import { computeReadTime, mutateDb, readDb, slugify } from "../../../lib/db";
import { jsonError, jsonOk } from "../../../lib/apiHelpers";

export async function GET() {
  const db = await readDb();
  const published = db.articles.filter(
    (article) => (article.status || "published") === "published"
  );
  return jsonOk({ articles: published, settings: db.settings });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const excerpt = String(body.excerpt || "").trim();
    const author = String(body.author || "").trim();
    const category = String(body.category || "Lifestyle").trim();
    const image =
      String(body.image || "").trim() ||
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200";
    const status = body.status === "draft" ? "draft" : "published";

    const paragraphs = Array.isArray(body.content)
      ? body.content.map((p) => String(p).trim()).filter(Boolean)
      : String(body.content || "")
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);

    if (!title) {
      return jsonError("Story title is required.", 400);
    }

    if (status === "published" && (!excerpt || !author || paragraphs.length === 0)) {
      return jsonError("Please complete all required fields.", 400);
    }

    const created = await mutateDb((db) => {
      if (!db.settings.allowPublicSubmissions && status === "published") {
        return { disabled: true };
      }

      const now = new Date().toISOString();
      const baseSlug = slugify(title) || `story-${Date.now()}`;
      const existingSlug = db.articles.some((item) => item.slug === baseSlug);
      const slug = existingSlug ? `${baseSlug}-${Date.now()}` : baseSlug;

      const nextId =
        db.articles.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

      const newArticle = {
        id: nextId,
        slug,
        title,
        excerpt: excerpt || "Draft in progress.",
        author: author || "Brandknew Contributor",
        category,
        image,
        content: paragraphs.length > 0 ? paragraphs : [""],
        date: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric"
        }),
        readTime: computeReadTime(paragraphs),
        featured: false,
        status,
        issueId: db.issues.find((i) => i.featured)?.id || null,
        tags: [category],
        createdAt: now,
        updatedAt: now
      };

      db.articles.unshift(newArticle);
      return { article: newArticle };
    });

    if (created.disabled) {
      return jsonError("Public submissions are currently paused by the editor.", 403);
    }

    return jsonOk({ article: created.article }, 201);
  } catch {
    return jsonError("Invalid request body.", 400);
  }
}
