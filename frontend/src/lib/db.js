import fs from "fs/promises";
import path from "path";
import seedArticles from "../data/articles";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const DEFAULT_CATEGORIES = [
  {
    id: 1,
    name: "Lifestyle",
    slug: "lifestyle",
    description: "Ideas for living more intentionally.",
    order: 1
  },
  {
    id: 2,
    name: "Design",
    slug: "design",
    description: "The beauty of thoughtful creativity.",
    order: 2
  },
  {
    id: 3,
    name: "Culture",
    slug: "culture",
    description: "People, perspectives and everything between.",
    order: 3
  },
  {
    id: 4,
    name: "Wellness",
    slug: "wellness",
    description: "A more considered approach to wellbeing.",
    order: 4
  }
];

const DEFAULT_ISSUES = [
  {
    id: 1,
    issueNumber: "ISSUE NO. 01",
    title: "The Art of Discovery",
    monthYear: "December 2026",
    coverImage:
      "https://images.unsplash.com/photo-1449247709967-d4461a6a6103?w=1200",
    flipbookUrl: "",
    description:
      "Our inaugural curated edition exploring slow living, thoughtful spaces, independent creativity, and everyday mindfulness.",
    status: "published",
    featured: true,
    createdAt: "2026-11-12T09:00:00.000Z"
  }
];

const DEFAULT_SETTINGS = {
  magazineName: "Brandknew",
  tagline: "An independent editorial space",
  contactEmail: "hello@brandknew.com",
  featuredIssueLabel: "ISSUE NO. 01",
  allowPublicSubmissions: true
};

function buildInitialDb() {
  const articles = seedArticles.map((article, index) => ({
    ...article,
    status: "published",
    issueId: 1,
    tags: [article.category],
    createdAt: new Date(
      Date.UTC(2026, 10, 12 - index * 3, 9, 0, 0)
    ).toISOString(),
    updatedAt: new Date(
      Date.UTC(2026, 10, 12 - index * 3, 9, 0, 0)
    ).toISOString()
  }));

  return {
    articles,
    issues: DEFAULT_ISSUES,
    categories: DEFAULT_CATEGORIES,
    subscribers: [],
    messages: [],
    settings: DEFAULT_SETTINGS
  };
}

let writeQueue = Promise.resolve();

export async function readDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);

    return {
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      issues: Array.isArray(parsed.issues) ? parsed.issues : DEFAULT_ISSUES,
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : DEFAULT_CATEGORIES,
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
    };
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    const initial = buildInitialDb();
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

export async function mutateDb(mutator) {
  const run = writeQueue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    return result;
  });

  writeQueue = run.catch(() => {});
  return run;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function computeReadTime(paragraphs) {
  const text = Array.isArray(paragraphs)
    ? paragraphs.join(" ")
    : String(paragraphs || "");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return `${Math.max(1, Math.ceil(words / 200))} min read`;
}
