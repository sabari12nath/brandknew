import { readDb } from "../../../../lib/db";
import { jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();

    const publishedArticles = db.articles.filter(
      (a) => (a.status || "published") === "published"
    );
    const draftArticles = db.articles.filter((a) => a.status === "draft");
    const archivedArticles = db.articles.filter(
      (a) => a.status === "archived"
    );
    const activeSubscribers = db.subscribers.filter(
      (s) => s.status !== "unsubscribed"
    );
    const unreadMessages = db.messages.filter((m) => m.status === "unread");

    const categoryCounts = db.categories.map((cat) => ({
      name: cat.name,
      count: db.articles.filter((a) => a.category === cat.name).length
    }));

    return jsonOk({
      stats: {
        totalArticles: db.articles.length,
        publishedCount: publishedArticles.length,
        draftCount: draftArticles.length,
        archivedCount: archivedArticles.length,
        issuesCount: db.issues.length,
        publishedIssuesCount: db.issues.filter((i) => i.status === "published")
          .length,
        categoriesCount: db.categories.length,
        subscribersCount: activeSubscribers.length,
        totalSubscribersCount: db.subscribers.length,
        unreadMessagesCount: unreadMessages.length,
        totalMessagesCount: db.messages.length
      },
      featuredArticle:
        publishedArticles.find((a) => a.featured) || publishedArticles[0] || null,
      featuredIssue:
        db.issues.find((i) => i.featured) || db.issues[0] || null,
      recentArticles: db.articles.slice(0, 5),
      recentMessages: db.messages.slice(0, 5),
      categoryCounts
    });
  });
}
