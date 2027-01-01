"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ArticleCard from "../components/ArticleCard";
import BrandFilm from "../components/BrandFilm";
import MagazineEditions from "../components/MagazineEditions";
import Newsletter from "../components/Newsletter";
import { useArticlesState, useCategories } from "../data/useArticles";

export default function Home() {
  const { articles, settings } = useArticlesState();
  const categories = useCategories();

  const featuredArticle =
    articles.find((article) => article.featured) || articles[0];

  const latestArticles = articles
    .filter((article) => article.id !== featuredArticle?.id)
    .slice(0, 3);

  const moreArticles = articles
    .filter((article) => article.id !== featuredArticle?.id)
    .slice(2, 5);

  return (
    <main>
      <section className="home-hero">
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <span className="eyebrow">
              {settings?.tagline || "An independent editorial space"}
            </span>
            <h1>
              Stories that
              <br />
              make you <span>think.</span>
            </h1>
            <p>
              A thoughtful collection of ideas, perspectives
              and inspiration for a life well observed.
            </p>

            <div className="home-hero-actions">
              <Link href="/explore" className="btn">
                Explore stories <ArrowUpRight size={16} />
              </Link>
              <Link href="/about" className="hero-text-link">
                Discover Brandknew <ArrowRight size={14} />
              </Link>
            </div>

            <div className="hero-note">
              <span className="hero-note-line" />
              <span>Curated stories on design, culture &amp; modern living</span>
            </div>
          </div>

          <div className="home-hero-image">
            <img
              src={featuredArticle?.image}
              alt={featuredArticle?.title || "Editorial inspiration"}
            />
            <div className="hero-image-caption">
              <span>THE ART OF DISCOVERY</span>
              <span>BRANDKNEW JOURNAL</span>
            </div>
            <span className="hero-side-label">
              {settings?.featuredIssueLabel || "ISSUE NO. 01"}
            </span>
          </div>
        </div>
      </section>

      <BrandFilm />

      <MagazineEditions mode="home" />

      {featuredArticle && (
        <section className="editor-section section">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Handpicked for you</span>
                <h2 className="section-title">Editor's pick</h2>
              </div>
              <Link href="/explore" className="btn-text">
                All stories <ArrowRight size={15} />
              </Link>
            </div>

            <div className="editor-feature">
              <Link
                href={`/article/${featuredArticle.slug}`}
                className="editor-image"
              >
                <img
                  src={featuredArticle.image}
                  alt={featuredArticle.title}
                />
              </Link>

              <div className="editor-content">
                <span className="article-category">
                  {featuredArticle.category}
                </span>
                <h3>
                  <Link href={`/article/${featuredArticle.slug}`}>
                    {featuredArticle.title}
                  </Link>
                </h3>
                <p>{featuredArticle.excerpt}</p>

                <div className="article-meta">
                  <span>By {featuredArticle.author}</span>
                  <span className="meta-dot" />
                  <span>{featuredArticle.readTime}</span>
                </div>

                <Link
                  href={`/article/${featuredArticle.slug}`}
                  className="btn editor-button"
                >
                  Read the story <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="latest-section section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Fresh perspectives</span>
              <h2 className="section-title">Latest stories</h2>
            </div>
            <Link href="/explore" className="btn-text">
              View all stories <ArrowRight size={15} />
            </Link>
          </div>

          <div className="article-grid">
            {latestArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        </div>
      </section>

      <section className="category-section">
        <div className="container category-inner">
          <div className="category-intro">
            <span className="eyebrow">Find your interest</span>
            <h2>Explore by category</h2>
            <p>
              Browse thoughtful stories across lifestyle, design, culture,
              and wellness curated for curious readers.
            </p>
          </div>

          <div className="category-list">
            {categories.map((category, index) => (
              <Link
                key={category.name}
                href={`/explore?category=${encodeURIComponent(category.name)}`}
                className="category-item"
              >
                <span className="category-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <span className="category-name">{category.name}</span>
                  <p>{category.description}</p>
                </div>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="more-stories-section section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Keep discovering</span>
              <h2 className="section-title">More to explore</h2>
            </div>
          </div>

          <div className="article-grid">
            {moreArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>

          <div className="home-bottom-link">
            <Link href="/explore" className="btn btn-outline">
              Explore all stories <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <Newsletter />
    </main>
  );
}
