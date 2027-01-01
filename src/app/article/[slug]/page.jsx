"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  FileText
} from "lucide-react";

import { useArticlesState } from "../../../data/useArticles";
import ArticleCard from "../../../components/ArticleCard";

export default function Article() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;

  const { articles, loaded } = useArticlesState();
  const article = articles.find((item) => item.slug === slug);

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (loaded && !article) {
      router.replace("/explore");
      return;
    }

    if (!article) return;

    try {
      const bookmarks = JSON.parse(
        localStorage.getItem("brandknew-bookmarks") || "[]"
      );

      setSaved(bookmarks.includes(article.id));
    } catch {
      setSaved(false);
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [article, loaded, router]);

  if (!article) {
    return null;
  }

  const toggleBookmark = () => {
    let bookmarks = [];

    try {
      bookmarks = JSON.parse(
        localStorage.getItem("brandknew-bookmarks") || "[]"
      );
    } catch {
      bookmarks = [];
    }

    const updated = saved
      ? bookmarks.filter((id) => id !== article.id)
      : [...bookmarks, article.id];

    localStorage.setItem(
      "brandknew-bookmarks",
      JSON.stringify(updated)
    );

    setSaved(!saved);
    window.dispatchEvent(new Event("bookmarksUpdated"));
  };

  const relatedArticles = articles
    .filter(
      (item) =>
        item.id !== article.id &&
        item.category === article.category
    )
    .slice(0, 3);

  const fallbackRelated = articles
    .filter((item) => item.id !== article.id)
    .slice(0, 3);

  const recommendations =
    relatedArticles.length > 0 ? relatedArticles : fallbackRelated;

  return (
    <>
      <section className="article-page">
        <div className="container article-container">

          {/* BREADCRUMB */}
          <div className="article-breadcrumb">
            <Link href="/explore">
              <ArrowLeft size={14} /> Back to stories
            </Link>

            <span>/</span>

            <span>{article.category}</span>
          </div>

          {/* ARTICLE HEADER */}
          <header className="article-header">
            <span className="article-category">
              {article.category}
            </span>

            <h1>{article.title}</h1>

            <p className="article-lead">{article.excerpt}</p>

            <div className="article-header-meta">
              <div className="article-author">
                <div className="author-avatar">
                  {article.author.charAt(0)}
                </div>

                <div>
                  <strong>{article.author}</strong>
                  <span>{article.date}</span>
                </div>
              </div>

              <div className="article-reading">
                <span>
                  <Clock3 size={14} />
                  {article.readTime}
                </span>

                <button
                  onClick={toggleBookmark}
                  className={`article-save ${saved ? "saved" : ""}`}
                >
                  <Bookmark
                    size={16}
                    fill={saved ? "currentColor" : "none"}
                  />

                  {saved ? "Saved" : "Save story"}
                </button>
              </div>
            </div>
          </header>

          {/* FEATURE IMAGE */}
          <div className="article-cover">
            <img src={article.image} alt={article.title} />
          </div>

          {/* ARTICLE BODY */}
          <div className="article-layout">
            <aside className="article-side-note">
              <span className="eyebrow">In this story</span>

              <p>
                A perspective on {article.category.toLowerCase()},
                everyday experiences and ideas worth considering.
              </p>

              <div className="article-side-line"></div>

              <span className="article-side-brand">
                BRANDKNEW JOURNAL
              </span>
            </aside>

            <article className="article-body">
              <p className="article-dropcap">
                {article.content[0]}
              </p>

              {article.content.slice(1).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}

              <div className="article-end-mark">
                <span></span>
                <span></span>
                <span></span>
              </div>

              <div className="article-end-note">
                <span className="eyebrow">End of story</span>
                <h3>Thank you for reading.</h3>
                <p>
                  If this story made you think, save it or share
                  it with someone who might enjoy it.
                </p>

                <div className="article-end-actions">
                  <button
                    onClick={toggleBookmark}
                    className="btn btn-outline"
                  >
                    <Bookmark
                      size={15}
                      fill={saved ? "currentColor" : "none"}
                    />
                    {saved ? "Remove bookmark" : "Save this story"}
                  </button>

                  {article.pdfUrl && (
                    <a
                      href={article.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                    >
                      <FileText size={15} />
                      Read / Download PDF
                    </a>
                  )}
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* RELATED STORIES */}
      <section className="section related-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Continue exploring</span>
              <h2 className="section-title">You might also like.</h2>
            </div>

            <Link href="/explore" className="btn-text">
              All stories <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="article-grid">
            {recommendations.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
