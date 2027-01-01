"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import ArticleCard from "../../components/ArticleCard";
import useArticles, { useCategories } from "../../data/useArticles";

function ExploreContent() {
  const articles = useArticles();
  const categoryList = useCategories();
  const categories = useMemo(
    () => ["All", ...categoryList.map((item) => item.name)],
    [categoryList]
  );
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialCategory = searchParams.get("category") || "All";

  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    setCategory(searchParams.get("category") || "All");
  }, [searchParams]);

  const filteredArticles = useMemo(() => {
    let result = [...articles];

    if (category !== "All") {
      result = result.filter(
        (article) => article.category === category
      );
    }

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter((article) =>
        [
          article.title,
          article.excerpt,
          article.author,
          article.category
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      );
    }

    result.sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      if (sort === "newest") {
        return dateB - dateA || b.id - a.id;
      }

      if (sort === "oldest") {
        return dateA - dateB || a.id - b.id;
      }

      return a.title.localeCompare(b.title);
    });

    return result;
  }, [articles, category, search, sort]);

  const changeCategory = (value) => {
    setCategory(value);

    if (value === "All") {
      router.replace("/explore", { scroll: false });
    } else {
      router.replace(`/explore?category=${encodeURIComponent(value)}`, {
        scroll: false
      });
    }
  };

  return (
    <main className="explore-page">
      <section className="page-hero explore-hero">
        <div className="container">
          <span className="eyebrow">The Brandknew journal</span>
          <h1>Explore <em>stories.</em></h1>
          <p>
            Discover ideas, inspiration and perspectives
            across the things that matter.
          </p>
        </div>
      </section>

      <section className="explore-content section">
        <div className="container">

          <div className="explore-toolbar">
            <div className="explore-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search stories, topics or authors..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="explore-sort">
              <SlidersHorizontal size={16} />
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="alphabetical">A to Z</option>
              </select>
            </div>
          </div>

          <div className="explore-categories">
            {categories.map((item) => (
              <button
                key={item}
                className={`category-filter ${
                  category === item ? "active" : ""
                }`}
                onClick={() => changeCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="explore-results-heading">
            <h2>
              {category === "All" ? "All stories" : category}
            </h2>
            <span>
              {filteredArticles.length}{" "}
              {filteredArticles.length === 1 ? "story" : "stories"}
            </span>
          </div>

          {filteredArticles.length > 0 ? (
            <div className="article-grid">
              {filteredArticles.map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No stories found.</h3>
              <p>
                Try another search term or explore a different category.
              </p>
              <button
                className="btn"
                onClick={() => {
                  setSearch("");
                  changeCategory("All");
                }}
              >
                Clear filters
              </button>
            </div>
          )}

        </div>
      </section>
    </main>
  );
}

export default function Explore() {
  return (
    <Suspense fallback={null}>
      <ExploreContent />
    </Suspense>
  );
}
