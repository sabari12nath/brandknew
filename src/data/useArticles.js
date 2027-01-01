"use client";

import { useEffect, useState } from "react";
import seedArticles from "./articles";
import DEFAULT_ISSUES from "./issues";
import { getAllArticles } from "./articleStore";

const DEFAULT_CATEGORIES = [
  {
    id: 1,
    name: "Lifestyle",
    slug: "lifestyle",
    description: "Ideas for living more intentionally."
  },
  {
    id: 2,
    name: "Design",
    slug: "design",
    description: "The beauty of thoughtful creativity."
  },
  {
    id: 3,
    name: "Culture",
    slug: "culture",
    description: "People, perspectives and everything between."
  },
  {
    id: 4,
    name: "Wellness",
    slug: "wellness",
    description: "A more considered approach to wellbeing."
  }
];

export function useArticlesState() {
  const [articles, setArticles] = useState(seedArticles);
  const [settings, setSettings] = useState({
    featuredIssueLabel: "ISSUE NO. 06",
    allowPublicSubmissions: true
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const loadArticles = async () => {
      try {
        const response = await fetch("/api/articles", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (active && Array.isArray(data.articles)) {
            setArticles(data.articles);
            if (data.settings) {
              setSettings((prev) => ({ ...prev, ...data.settings }));
            }
            setLoaded(true);
            return;
          }
        }
      } catch {
        // Fallback to local store if API is unavailable.
      }

      if (active) {
        setArticles(getAllArticles());
        setLoaded(true);
      }
    };

    loadArticles();

    window.addEventListener("articlesUpdated", loadArticles);
    window.addEventListener("storage", loadArticles);

    return () => {
      active = false;
      window.removeEventListener("articlesUpdated", loadArticles);
      window.removeEventListener("storage", loadArticles);
    };
  }, []);

  return { articles, settings, loaded };
}

export function useCategories() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const response = await fetch("/api/categories", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (active && Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
          }
        }
      } catch {
        // Keep default categories on error.
      }
    };

    loadCategories();
    window.addEventListener("categoriesUpdated", loadCategories);

    return () => {
      active = false;
      window.removeEventListener("categoriesUpdated", loadCategories);
    };
  }, []);

  return categories;
}

export function useIssues() {
  const [issues, setIssues] = useState(DEFAULT_ISSUES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const loadIssues = async () => {
      try {
        const response = await fetch("/api/issues", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (active && Array.isArray(data.issues) && data.issues.length > 0) {
            setIssues(data.issues);
            setLoaded(true);
            return;
          }
        }
      } catch {
        // Keep default editions if API is temporarily unavailable.
      }
      if (active) setLoaded(true);
    };

    loadIssues();
    window.addEventListener("issuesUpdated", loadIssues);

    return () => {
      active = false;
      window.removeEventListener("issuesUpdated", loadIssues);
    };
  }, []);

  return { issues, loaded };
}

export default function useArticles() {
  const { articles } = useArticlesState();
  return articles;
}
