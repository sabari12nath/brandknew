import pg from "pg";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_ISSUE,
  SEED_ARTICLES
} from "./seedData.js";

const { Pool } = pg;

function shouldUseSsl(connectionString) {
  const mode = (process.env.DATABASE_SSL || "auto").toLowerCase();
  if (mode === "true" || mode === "require") return true;
  if (mode === "false") return false;
  if (!connectionString) return false;
  return (
    !connectionString.includes("localhost") &&
    !connectionString.includes("127.0.0.1")
  );
}

let pool;

function createPool(connectionString) {
  return new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString)
      ? { rejectUnauthorized: false }
      : false
  });
}

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not set. Add your PostgreSQL connection string in backend/.env"
      );
    }

    pool = createPool(connectionString);
  }
  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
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

export function mapArticle(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    author: row.author,
    category: row.category,
    image: row.image,
    pdfUrl: row.pdf_url || "",
    content: Array.isArray(row.content) ? row.content : [],
    date: row.date,
    readTime: row.read_time,
    featured: Boolean(row.featured),
    status: row.status,
    issueId: row.issue_id,
    tags: Array.isArray(row.tags) ? row.tags : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapIssue(row) {
  return {
    id: row.id,
    issueNumber: row.issue_number,
    title: row.title,
    monthYear: row.month_year,
    coverImage: row.cover_image,
    flipbookUrl: row.flipbook_url || "",
    pdfUrl: row.pdf_url || "",
    description: row.description || "",
    status: row.status,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    ...(row.article_count !== undefined
      ? { articleCount: Number(row.article_count) }
      : {})
  };
}

export function mapCategory(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    order: row.sort_order,
    ...(row.article_count !== undefined
      ? { articleCount: Number(row.article_count) }
      : {})
  };
}

export function mapSubscriber(row) {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    subscribedAt: row.subscribed_at
  };
}

export function mapMessage(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.created_at
  };
}

export function mapSettings(row) {
  return {
    magazineName: row.magazine_name,
    tagline: row.tagline,
    contactEmail: row.contact_email,
    featuredIssueLabel: row.featured_issue_label,
    allowPublicSubmissions: Boolean(row.allow_public_submissions)
  };
}

export async function initDatabase() {
  // Use direct (unpooled) connection for schema DDL per Neon best practices when available.
  const directUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const migrationPool = createPool(directUrl);
  const runMigrationQuery = (text, params = []) =>
    migrationPool.query(text, params);

  try {
    await runMigrationQuery(`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS issues (
      id SERIAL PRIMARY KEY,
      issue_number TEXT NOT NULL,
      title TEXT NOT NULL,
      month_year TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      flipbook_url TEXT NOT NULL DEFAULT '',
      pdf_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS articles (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      image TEXT NOT NULL DEFAULT '',
      pdf_url TEXT NOT NULL DEFAULT '',
      content JSONB NOT NULL DEFAULT '[]'::jsonb,
      date TEXT NOT NULL,
      read_time TEXT NOT NULL,
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'published',
      issue_id INTEGER REFERENCES issues(id) ON DELETE SET NULL,
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT 'General enquiry',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unread',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      magazine_name TEXT NOT NULL DEFAULT 'Brandknew',
      tagline TEXT NOT NULL DEFAULT 'An independent editorial space',
      contact_email TEXT NOT NULL DEFAULT 'hello@brandknew.com',
      featured_issue_label TEXT NOT NULL DEFAULT 'ISSUE NO. 01',
      allow_public_submissions BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT settings_singleton CHECK (id = 1)
    );
  `);

  await runMigrationQuery(`
    INSERT INTO settings (id, magazine_name, tagline, contact_email, featured_issue_label, allow_public_submissions)
    VALUES (1, 'Brandknew', 'An independent editorial space', 'hello@brandknew.com', 'ISSUE NO. 01', TRUE)
    ON CONFLICT (id) DO NOTHING;
  `);

  const catCount = await runMigrationQuery("SELECT COUNT(*)::int AS count FROM categories");
  if (catCount.rows[0].count === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await runMigrationQuery(
        `INSERT INTO categories (name, slug, description, sort_order)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (name) DO NOTHING`,
        [cat.name, cat.slug, cat.description, cat.order]
      );
    }
  }

  let defaultIssueId = null;
  const issueCount = await runMigrationQuery("SELECT id FROM issues ORDER BY id ASC LIMIT 1");
  if (issueCount.rows.length === 0) {
    const insertedIssue = await runMigrationQuery(
      `INSERT INTO issues (issue_number, title, month_year, cover_image, flipbook_url, pdf_url, description, status, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        DEFAULT_ISSUE.issueNumber,
        DEFAULT_ISSUE.title,
        DEFAULT_ISSUE.monthYear,
        DEFAULT_ISSUE.coverImage,
        DEFAULT_ISSUE.flipbookUrl,
        DEFAULT_ISSUE.pdfUrl,
        DEFAULT_ISSUE.description,
        DEFAULT_ISSUE.status,
        DEFAULT_ISSUE.featured
      ]
    );
    defaultIssueId = insertedIssue.rows[0].id;
  } else {
    defaultIssueId = issueCount.rows[0].id;
  }

  const artCount = await runMigrationQuery("SELECT COUNT(*)::int AS count FROM articles");
  if (artCount.rows[0].count === 0) {
    for (let i = 0; i < SEED_ARTICLES.length; i++) {
      const a = SEED_ARTICLES[i];
      const createdAt = new Date(Date.UTC(2026, 10, 12 - i * 3, 9, 0, 0));
      await runMigrationQuery(
        `INSERT INTO articles (slug, title, excerpt, author, category, image, pdf_url, content, date, read_time, featured, status, issue_id, tags, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, '', $7::jsonb, $8, $9, $10, 'published', $11, $12::jsonb, $13, $13)
         ON CONFLICT (slug) DO NOTHING`,
        [
          a.slug,
          a.title,
          a.excerpt,
          a.author,
          a.category,
          a.image,
          JSON.stringify(a.content),
          a.date,
          a.readTime,
          Boolean(a.featured),
          defaultIssueId,
          JSON.stringify([a.category]),
          createdAt.toISOString()
        ]
      );
    }
  }
  } finally {
    await migrationPool.end();
  }
}
