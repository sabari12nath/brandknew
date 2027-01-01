import { mutateDb, readDb } from "../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    const issues = db.issues.map((issue) => ({
      ...issue,
      articleCount: db.articles.filter(
        (article) => Number(article.issueId) === Number(issue.id)
      ).length
    }));
    return jsonOk({ issues });
  });
}

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const body = await request.json();
      const issueNumber = String(body.issueNumber || "").trim();
      const title = String(body.title || "").trim();
      const monthYear = String(body.monthYear || "").trim();
      const coverImage =
        String(body.coverImage || "").trim() ||
        "https://images.unsplash.com/photo-1449247709967-d4461a6a6103?w=1200";
      const flipbookUrl = String(body.flipbookUrl || "").trim();
      const pdfUrl = String(body.pdfUrl || "").trim();
      const description = String(body.description || "").trim();
      const status = body.status === "published" ? "published" : "draft";
      const featured = Boolean(body.featured);

      if (!issueNumber || !title || !monthYear) {
        return jsonError("Issue number, title, and month/year are required.", 400);
      }

      const issue = await mutateDb((db) => {
        const nextId =
          db.issues.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

        if (featured) {
          db.issues.forEach((item) => {
            item.featured = false;
          });
          db.settings.featuredIssueLabel = issueNumber;
        }

        const created = {
          id: nextId,
          issueNumber,
          title,
          monthYear,
          coverImage,
          flipbookUrl,
          pdfUrl,
          description,
          status,
          featured,
          createdAt: new Date().toISOString()
        };

        db.issues.unshift(created);
        return created;
      });

      return jsonOk({ issue }, 201);
    } catch {
      return jsonError("Invalid issue payload.", 400);
    }
  });
}
