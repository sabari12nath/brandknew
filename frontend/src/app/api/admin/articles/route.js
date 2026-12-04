import { computeReadTime, mutateDb, readDb, slugify } from "../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    return jsonOk({
      articles: db.articles,
      categories: db.categories,
      issues: db.issues
    });
  });
}

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const body = await request.json();
      const title = String(body.title || "").trim();
      const excerpt = String(body.excerpt || "").trim();
      const author = String(body.author || "").trim();
      const category = String(body.category || "Lifestyle").trim();
      const image =
        String(body.image || "").trim() ||
        "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200";
      const status = ["published", "draft", "archived"].includes(body.status)
        ? body.status
        : "draft";
      const featured = Boolean(body.featured);
      const issueId = body.issueId ? Number(body.issueId) : null;
      const pdfUrl = String(body.pdfUrl || "").trim();
      const tags = Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(body.tags || "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);

      const paragraphs = Array.isArray(body.content)
        ? body.content.map((p) => String(p).trim()).filter(Boolean)
        : String(body.content || "")
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);

      if (!title || !author) {
        return jsonError("Title and author are required.", 400);
      }

      const article = await mutateDb((db) => {
        const now = new Date().toISOString();
        const requestedSlug = slugify(body.slug || title) || `story-${Date.now()}`;
        const slugTaken = db.articles.some((a) => a.slug === requestedSlug);
        const slug = slugTaken ? `${requestedSlug}-${Date.now()}` : requestedSlug;

        const nextId =
          db.articles.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

        if (featured) {
          db.articles.forEach((a) => {
            a.featured = false;
          });
        }

        const created = {
          id: nextId,
          slug,
          title,
          excerpt: excerpt || paragraphs[0] || "",
          author,
          category,
          image,
          content: paragraphs.length > 0 ? paragraphs : [excerpt || title],
          date:
            String(body.date || "").trim() ||
            new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric"
            }),
          readTime: computeReadTime(paragraphs),
          featured,
          status,
          issueId,
          pdfUrl,
          tags: tags.length > 0 ? tags : [category],
          createdAt: now,
          updatedAt: now
        };

        db.articles.unshift(created);
        return created;
      });

      return jsonOk({ article }, 201);
    } catch {
      return jsonError("Invalid article payload.", 400);
    }
  });
}
