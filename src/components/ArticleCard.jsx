
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ArrowUpRight } from "lucide-react";

export default function ArticleCard({ article }) {
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    const updateBookmark = () => {
      try {
        const saved = JSON.parse(
          localStorage.getItem("brandknew-bookmarks") || "[]"
        );

        setIsBookmarked(
          saved.some((id) => String(id) === String(article.id))
        );
      } catch {
        setIsBookmarked(false);
      }
    };

    updateBookmark();

    window.addEventListener("bookmarksUpdated", updateBookmark);
    window.addEventListener("storage", updateBookmark);

    return () => {
      window.removeEventListener("bookmarksUpdated", updateBookmark);
      window.removeEventListener("storage", updateBookmark);
    };
  }, [article.id]);

  const toggleBookmark = (event) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      const saved = JSON.parse(
        localStorage.getItem("brandknew-bookmarks") || "[]"
      );

      const alreadySaved = saved.some(
        (id) => String(id) === String(article.id)
      );

      const updated = alreadySaved
        ? saved.filter((id) => String(id) !== String(article.id))
        : [...saved, article.id];

      localStorage.setItem(
        "brandknew-bookmarks",
        JSON.stringify(updated)
      );

      setIsBookmarked(!alreadySaved);

      window.dispatchEvent(new Event("bookmarksUpdated"));
    } catch (error) {
      console.error("Bookmark error:", error);
    }
  };

  if (!article) return null;

  return (
    <article className="article-card">

      <div className="article-card-image-wrap">
        <Link href={`/article/${article.slug}`}>
          <img
            className="article-card-image"
            src={article.image}
            alt={article.title}
            loading="lazy"
          />
        </Link>

        <button
          type="button"
          className={`bookmark-btn ${
            isBookmarked ? "saved" : ""
          }`}
          onClick={toggleBookmark}
          aria-label={
            isBookmarked ? "Remove bookmark" : "Save article"
          }
          title={
            isBookmarked ? "Remove bookmark" : "Save article"
          }
        >
          <Bookmark
            size={17}
            fill={isBookmarked ? "currentColor" : "none"}
          />
        </button>
      </div>

      <div className="article-card-content">

        <span className="article-category">
          {article.category}
        </span>

        <Link
          href={`/article/${article.slug}`}
          className="article-card-title-link"
        >
          <h3 className="article-card-title">
            {article.title}
          </h3>
        </Link>

        <p className="article-card-excerpt">
          {article.excerpt}
        </p>

        <div className="article-card-footer">
          <div className="article-card-meta">
            <span>{article.author}</span>
            <span>{article.readTime}</span>
          </div>

          <Link
            href={`/article/${article.slug}`}
            className="article-card-read"
            aria-label={`Read ${article.title}`}
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>

      </div>
    </article>
  );
}
