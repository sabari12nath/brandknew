
import seedArticles from "./articles";

const USER_ARTICLES_KEY = "brandknew-user-articles";

export function getAllArticles() {
  let userArticles = [];

  if (typeof window !== "undefined") {
    try {
      userArticles = JSON.parse(
        localStorage.getItem(USER_ARTICLES_KEY) || "[]"
      );
    } catch {
      userArticles = [];
    }
  }

  // Show newly published articles first.
  const combined = [...userArticles, ...seedArticles];

  // Avoid duplicate articles if storage contains repeated entries.
  const seen = new Set();

  return combined.filter((article) => {
    if (!article.slug || seen.has(article.slug)) return false;
    seen.add(article.slug);
    return true;
  });
}

export function getArticleBySlug(slug) {
  return getAllArticles().find(
    (article) => article.slug === slug
  );
}

export function saveUserArticle(article) {
  if (typeof window === "undefined") return;

  const existing = JSON.parse(
    localStorage.getItem(USER_ARTICLES_KEY) || "[]"
  );

  const updated = [
    article,
    ...existing.filter((item) => item.slug !== article.slug)
  ];

  localStorage.setItem(
    USER_ARTICLES_KEY,
    JSON.stringify(updated)
  );

  window.dispatchEvent(new Event("articlesUpdated"));
}
