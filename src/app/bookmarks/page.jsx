"use client";

import { useCallback, useEffect, useState } from "react";
import { Bookmark, ArrowRight } from "lucide-react";
import Link from "next/link";
import ArticleCard from "../../components/ArticleCard";
import useArticles from "../../data/useArticles";

export default function Bookmarks() {
  const articles = useArticles();
  const [savedArticles, setSavedArticles] = useState([]);

  const loadBookmarks = useCallback(() => {
    try {
      const savedIds = JSON.parse(
        localStorage.getItem("brandknew-bookmarks") || "[]"
      );

      const bookmarked = articles.filter((article) =>
        savedIds.some((id) => String(id) === String(article.id))
      );

      setSavedArticles(bookmarked);
    } catch {
      setSavedArticles([]);
    }
  }, [articles]);

  useEffect(() => {
    loadBookmarks();

    window.addEventListener("bookmarksUpdated", loadBookmarks);
    window.addEventListener("storage", loadBookmarks);

    return () => {
      window.removeEventListener("bookmarksUpdated", loadBookmarks);
      window.removeEventListener("storage", loadBookmarks);
    };
  }, [loadBookmarks]);

  return (
    <main className="bookmarks-page">
      <section className="bookmarks-hero">
        <div className="container">
          <span className="eyebrow">Your personal collection</span>
          <h1>Stories worth <em>keeping.</em></h1>
          <p>
            Your saved reads, gathered in one thoughtful place.
            Come back whenever you're ready.
          </p>
        </div>
      </section>

      <section className="bookmarks-content">
        <div className="container">
          <div className="bookmarks-heading">
            <div>
              <span className="eyebrow">Your library</span>
              <h2>Saved stories</h2>
            </div>

            <span className="bookmarks-count">
              {savedArticles.length}{" "}
              {savedArticles.length === 1 ? "story" : "stories"}
            </span>
          </div>

          {savedArticles.length > 0 ? (
            <div className="article-grid">
              {savedArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                />
              ))}
            </div>
          ) : (
            <div className="bookmarks-empty">
              <div className="bookmarks-empty-icon">
                <Bookmark size={27} />
              </div>

              <h3>Your reading list is waiting.</h3>
              <p>
                Save the articles you love and they'll appear
                here whenever you need them.
              </p>

              <Link href="/explore" className="btn">
                Explore stories <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
