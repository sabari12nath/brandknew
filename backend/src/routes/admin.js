import fs from "fs";
import fsPromises from "fs/promises";
import express from "express";
import { extractText, getDocumentProxy, getMeta } from "unpdf";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getSessionFromRequest,
  requireAdmin,
  validateAdminCredentials
} from "../auth.js";
import {
  computeReadTime,
  mapArticle,
  mapCategory,
  mapIssue,
  mapMessage,
  mapSettings,
  mapSubscriber,
  query,
  slugify
} from "../db.js";
import {
  cleanupTempUpload,
  persistUploadedFile,
  uploadMiddleware
} from "../uploads.js";

const router = express.Router();

function cleanExtractedText(pages) {
  const joined = (Array.isArray(pages) ? pages : [String(pages || "")])
    .map((page) => String(page || "").trim())
    .filter(Boolean)
    .join("\n\n");

  const normalized = joined
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  return normalized
    .split(/\n{2,}/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

function getCookieOptions(req, maxAge) {
  const isHttps =
    req.secure || req.headers["x-forwarded-proto"] === "https";
  return {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
    maxAge
  };
}

router.post("/login", (req, res) => {
  const email = String(req.body?.email || "").trim();
  const password = String(req.body?.password || "");

  if (!validateAdminCredentials(email, password)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const token = createAdminSessionToken(email);
  res.cookie(
    ADMIN_COOKIE_NAME,
    token,
    getCookieOptions(req, 1000 * 60 * 60 * 24 * 7)
  );

  return res.json({
    authenticated: true,
    email: email.toLowerCase(),
    token
  });
});

router.post("/logout", (req, res) => {
  res.cookie(ADMIN_COOKIE_NAME, "", getCookieOptions(req, 0));
  return res.json({ authenticated: false });
});

router.get("/session", (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.json({ authenticated: false });
  }
  return res.json({ authenticated: true, email: session.email });
});

router.use(requireAdmin);

router.get("/overview", async (_req, res) => {
  try {
    const [articlesRes, issuesRes, categoriesRes, subscribersRes, messagesRes] =
      await Promise.all([
        query("SELECT * FROM articles ORDER BY created_at DESC, id DESC"),
        query("SELECT * FROM issues ORDER BY featured DESC, id DESC"),
        query("SELECT * FROM categories ORDER BY sort_order ASC, id ASC"),
        query("SELECT * FROM subscribers ORDER BY subscribed_at DESC, id DESC"),
        query("SELECT * FROM messages ORDER BY created_at DESC, id DESC")
      ]);

    const articles = articlesRes.rows.map(mapArticle);
    const issues = issuesRes.rows.map(mapIssue);
    const categories = categoriesRes.rows.map(mapCategory);
    const subscribers = subscribersRes.rows.map(mapSubscriber);
    const messages = messagesRes.rows.map(mapMessage);

    const published = articles.filter((a) => a.status === "published");
    const drafts = articles.filter((a) => a.status === "draft");
    const archived = articles.filter((a) => a.status === "archived");
    const activeSubscribers = subscribers.filter(
      (s) => s.status !== "unsubscribed"
    );
    const unreadMessages = messages.filter((m) => m.status === "unread");

    const categoryCounts = categories.map((cat) => ({
      name: cat.name,
      count: articles.filter((a) => a.category === cat.name).length
    }));

    res.json({
      stats: {
        totalArticles: articles.length,
        publishedCount: published.length,
        draftCount: drafts.length,
        archivedCount: archived.length,
        issuesCount: issues.length,
        publishedIssuesCount: issues.filter((i) => i.status === "published")
          .length,
        categoriesCount: categories.length,
        subscribersCount: activeSubscribers.length,
        totalSubscribersCount: subscribers.length,
        unreadMessagesCount: unreadMessages.length,
        totalMessagesCount: messages.length
      },
      featuredArticle:
        published.find((a) => a.featured) || published[0] || null,
      featuredIssue: issues.find((i) => i.featured) || issues[0] || null,
      recentArticles: articles.slice(0, 5),
      recentMessages: messages.slice(0, 5),
      categoryCounts
    });
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to load overview." });
  }
});

// ARTICLES
router.get("/articles", async (_req, res) => {
  try {
    const [articlesRes, categoriesRes, issuesRes] = await Promise.all([
      query("SELECT * FROM articles ORDER BY created_at DESC, id DESC"),
      query("SELECT * FROM categories ORDER BY sort_order ASC, id ASC"),
      query("SELECT * FROM issues ORDER BY featured DESC, id DESC")
    ]);

    res.json({
      articles: articlesRes.rows.map(mapArticle),
      categories: categoriesRes.rows.map(mapCategory),
      issues: issuesRes.rows.map(mapIssue)
    });
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to load articles." });
  }
});

router.post("/articles", async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || "").trim();
    const excerpt = String(body.excerpt || "").trim();
    const author = String(body.author || "").trim();
    const category = String(body.category || "Lifestyle").trim();
    const image =
      String(body.image || "").trim() ||
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200";
    const pdfUrl = String(body.pdfUrl || "").trim();
    const status = ["published", "draft", "archived"].includes(body.status)
      ? body.status
      : "draft";
    const featured = Boolean(body.featured);
    const issueId = body.issueId ? Number(body.issueId) : null;
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(body.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const paragraphs = Array.isArray(body.content)
      ? body.content.map((p) => String(p).trim()).filter(Boolean)
      : String(body.content || "")
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);

    if (!title || !author) {
      return res.status(400).json({ error: "Title and author are required." });
    }

    const requestedSlug = slugify(body.slug || title) || `story-${Date.now()}`;
    const existingSlug = await query(
      "SELECT 1 FROM articles WHERE slug = $1 LIMIT 1",
      [requestedSlug]
    );
    const slug =
      existingSlug.rows.length > 0
        ? `${requestedSlug}-${Date.now()}`
        : requestedSlug;

    if (featured) {
      await query("UPDATE articles SET featured = FALSE WHERE featured = TRUE");
    }

    const finalContent =
      paragraphs.length > 0 ? paragraphs : [excerpt || title];
    const dateLabel =
      String(body.date || "").trim() ||
      new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });

    const inserted = await query(
      `INSERT INTO articles (slug, title, excerpt, author, category, image, pdf_url, content, date, read_time, featured, status, issue_id, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14::jsonb)
       RETURNING *`,
      [
        slug,
        title,
        excerpt || finalContent[0] || "",
        author,
        category,
        image,
        pdfUrl,
        JSON.stringify(finalContent),
        dateLabel,
        computeReadTime(finalContent),
        featured,
        status,
        issueId,
        JSON.stringify(tags.length > 0 ? tags : [category])
      ]
    );

    res.status(201).json({ article: mapArticle(inserted.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid article payload." });
  }
});

router.patch("/articles/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const currentRes = await query("SELECT * FROM articles WHERE id = $1", [id]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: "Article not found." });
    }

    const current = currentRes.rows[0];
    const body = req.body || {};

    let nextSlug = current.slug;
    if (body.slug !== undefined && String(body.slug).trim()) {
      const candidate = slugify(body.slug);
      const dup = await query(
        "SELECT 1 FROM articles WHERE slug = $1 AND id <> $2 LIMIT 1",
        [candidate, id]
      );
      if (candidate && dup.rows.length === 0) {
        nextSlug = candidate;
      }
    }

    let nextContent = current.content;
    if (body.content !== undefined) {
      const parsed = Array.isArray(body.content)
        ? body.content.map((p) => String(p).trim()).filter(Boolean)
        : String(body.content)
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);
      if (parsed.length > 0) {
        nextContent = parsed;
      }
    }

    if (body.featured === true) {
      await query("UPDATE articles SET featured = FALSE WHERE id <> $1", [id]);
    }

    const nextTags =
      body.tags !== undefined
        ? Array.isArray(body.tags)
          ? body.tags.map((t) => String(t).trim()).filter(Boolean)
          : String(body.tags)
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
        : current.tags;

    const updated = await query(
      `UPDATE articles
       SET title = $1,
           slug = $2,
           excerpt = $3,
           author = $4,
           category = $5,
           image = $6,
           pdf_url = $7,
           content = $8::jsonb,
           read_time = $9,
           date = $10,
           status = $11,
           featured = $12,
           issue_id = $13,
           tags = $14::jsonb,
           updated_at = NOW()
       WHERE id = $15
       RETURNING *`,
      [
        body.title !== undefined
          ? String(body.title).trim() || current.title
          : current.title,
        nextSlug,
        body.excerpt !== undefined
          ? String(body.excerpt).trim()
          : current.excerpt,
        body.author !== undefined
          ? String(body.author).trim()
          : current.author,
        body.category !== undefined
          ? String(body.category).trim()
          : current.category,
        body.image !== undefined
          ? String(body.image).trim() || current.image
          : current.image,
        body.pdfUrl !== undefined
          ? String(body.pdfUrl).trim()
          : current.pdf_url,
        JSON.stringify(nextContent),
        body.content !== undefined
          ? computeReadTime(nextContent)
          : current.read_time,
        body.date !== undefined ? String(body.date).trim() : current.date,
        body.status && ["published", "draft", "archived"].includes(body.status)
          ? body.status
          : current.status,
        body.featured !== undefined ? Boolean(body.featured) : current.featured,
        body.issueId !== undefined
          ? body.issueId
            ? Number(body.issueId)
            : null
          : current.issue_id,
        JSON.stringify(nextTags || []),
        id
      ]
    );

    res.json({ article: mapArticle(updated.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid update payload." });
  }
});

router.delete("/articles/:id", async (req, res) => {
  const id = Number(req.params.id);
  const result = await query("DELETE FROM articles WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Article not found." });
  }
  return res.json({ deleted: true });
});

// ISSUES
router.get("/issues", async (_req, res) => {
  try {
    const result = await query(`
      SELECT i.*, COUNT(a.id)::int AS article_count
      FROM issues i
      LEFT JOIN articles a ON a.issue_id = i.id
      GROUP BY i.id
      ORDER BY i.featured DESC, i.id DESC
    `);
    res.json({ issues: result.rows.map(mapIssue) });
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to load issues." });
  }
});

router.post("/issues", async (req, res) => {
  try {
    const body = req.body || {};
    const issueNumber = String(body.issueNumber || "").trim();
    const title = String(body.title || "").trim();
    const monthYear = String(body.monthYear || "").trim();
    const coverImage =
      String(body.coverImage || "").trim() ||
      "https://images.unsplash.com/photo-1449247709967-d4461a6a6103?w=1200";
    const flipbookUrl = String(body.flipbookUrl || "").trim();
    const pdfUrl = String(body.pdfUrl || "").trim();
    const description = String(body.description || "").trim();
    const status = body.status === "published" ? "published" : "draft";
    const featured = Boolean(body.featured);

    if (!issueNumber || !title || !monthYear) {
      return res.status(400).json({
        error: "Issue number, title, and month/year are required."
      });
    }

    if (featured) {
      await query("UPDATE issues SET featured = FALSE WHERE featured = TRUE");
      await query("UPDATE settings SET featured_issue_label = $1 WHERE id = 1", [
        issueNumber
      ]);
    }

    const inserted = await query(
      `INSERT INTO issues (issue_number, title, month_year, cover_image, flipbook_url, pdf_url, description, status, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        issueNumber,
        title,
        monthYear,
        coverImage,
        flipbookUrl,
        pdfUrl,
        description,
        status,
        featured
      ]
    );

    res.status(201).json({ issue: mapIssue(inserted.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid issue payload." });
  }
});

router.patch("/issues/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const currentRes = await query("SELECT * FROM issues WHERE id = $1", [id]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: "Issue not found." });
    }

    const current = currentRes.rows[0];
    const body = req.body || {};
    const nextIssueNumber =
      body.issueNumber !== undefined
        ? String(body.issueNumber).trim()
        : current.issue_number;

    if (body.featured === true) {
      await query("UPDATE issues SET featured = FALSE WHERE id <> $1", [id]);
      await query("UPDATE settings SET featured_issue_label = $1 WHERE id = 1", [
        nextIssueNumber
      ]);
    }

    const updated = await query(
      `UPDATE issues
       SET issue_number = $1,
           title = $2,
           month_year = $3,
           cover_image = $4,
           flipbook_url = $5,
           pdf_url = $6,
           description = $7,
           status = $8,
           featured = $9
       WHERE id = $10
       RETURNING *`,
      [
        nextIssueNumber,
        body.title !== undefined ? String(body.title).trim() : current.title,
        body.monthYear !== undefined
          ? String(body.monthYear).trim()
          : current.month_year,
        body.coverImage !== undefined
          ? String(body.coverImage).trim() || current.cover_image
          : current.cover_image,
        body.flipbookUrl !== undefined
          ? String(body.flipbookUrl).trim()
          : current.flipbook_url,
        body.pdfUrl !== undefined
          ? String(body.pdfUrl).trim()
          : current.pdf_url,
        body.description !== undefined
          ? String(body.description).trim()
          : current.description,
        body.status && ["published", "draft"].includes(body.status)
          ? body.status
          : current.status,
        body.featured !== undefined ? Boolean(body.featured) : current.featured,
        id
      ]
    );

    res.json({ issue: mapIssue(updated.rows[0]) });
  } catch (error) {
    res
      .status(400)
      .json({ error: error.message || "Invalid issue update payload." });
  }
});

router.delete("/issues/:id", async (req, res) => {
  const id = Number(req.params.id);
  const result = await query("DELETE FROM issues WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Issue not found." });
  }
  return res.json({ deleted: true });
});

// CATEGORIES
router.get("/categories", async (_req, res) => {
  try {
    const result = await query(`
      SELECT c.*, COUNT(a.id)::int AS article_count
      FROM categories c
      LEFT JOIN articles a ON a.category = c.name
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `);
    res.json({ categories: result.rows.map(mapCategory) });
  } catch (error) {
    res
      .status(500)
      .json({ error: error.message || "Failed to load categories." });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    if (!name) {
      return res.status(400).json({ error: "Category name is required." });
    }

    const dup = await query(
      "SELECT 1 FROM categories WHERE LOWER(name) = LOWER($1) LIMIT 1",
      [name]
    );
    if (dup.rows.length > 0) {
      return res
        .status(409)
        .json({ error: "A category with that name already exists." });
    }

    const maxOrder = await query(
      "SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM categories"
    );
    const order = req.body?.order
      ? Number(req.body.order)
      : maxOrder.rows[0].max_order + 1;

    const inserted = await query(
      `INSERT INTO categories (name, slug, description, sort_order)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        name,
        slugify(name),
        description || `Curated stories on ${name.toLowerCase()}.`,
        order
      ]
    );

    res.status(201).json({ category: mapCategory(inserted.rows[0]) });
  } catch (error) {
    res
      .status(400)
      .json({ error: error.message || "Invalid category payload." });
  }
});

router.patch("/categories/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const currentRes = await query("SELECT * FROM categories WHERE id = $1", [
      id
    ]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: "Category not found." });
    }

    const current = currentRes.rows[0];
    const body = req.body || {};
    const nextName =
      body.name !== undefined
        ? String(body.name).trim() || current.name
        : current.name;

    if (nextName !== current.name) {
      await query("UPDATE articles SET category = $1 WHERE category = $2", [
        nextName,
        current.name
      ]);
    }

    const updated = await query(
      `UPDATE categories
       SET name = $1, slug = $2, description = $3, sort_order = $4
       WHERE id = $5
       RETURNING *`,
      [
        nextName,
        slugify(nextName),
        body.description !== undefined
          ? String(body.description).trim()
          : current.description,
        body.order !== undefined ? Number(body.order) : current.sort_order,
        id
      ]
    );

    res.json({ category: mapCategory(updated.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid category update." });
  }
});

router.delete("/categories/:id", async (req, res) => {
  const id = Number(req.params.id);
  const result = await query("DELETE FROM categories WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Category not found." });
  }
  return res.json({ deleted: true });
});

// SUBSCRIBERS
router.get("/subscribers", async (_req, res) => {
  const result = await query(
    "SELECT * FROM subscribers ORDER BY subscribed_at DESC, id DESC"
  );
  res.json({ subscribers: result.rows.map(mapSubscriber) });
});

router.post("/subscribers", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ error: "Valid email address is required." });
    }

    const existing = await query(
      "SELECT 1 FROM subscribers WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Subscriber already exists." });
    }

    const inserted = await query(
      "INSERT INTO subscribers (email, status) VALUES ($1, 'active') RETURNING *",
      [email]
    );
    res.status(201).json({ subscriber: mapSubscriber(inserted.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid subscriber payload." });
  }
});

router.patch("/subscribers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const nextStatus =
    req.body?.status === "unsubscribed" ? "unsubscribed" : "active";
  const updated = await query(
    "UPDATE subscribers SET status = $1 WHERE id = $2 RETURNING *",
    [nextStatus, id]
  );
  if (updated.rows.length === 0) {
    return res.status(404).json({ error: "Subscriber not found." });
  }
  return res.json({ subscriber: mapSubscriber(updated.rows[0]) });
});

router.delete("/subscribers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const result = await query("DELETE FROM subscribers WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Subscriber not found." });
  }
  return res.json({ deleted: true });
});

// MESSAGES
router.get("/messages", async (_req, res) => {
  const result = await query(
    "SELECT * FROM messages ORDER BY created_at DESC, id DESC"
  );
  res.json({ messages: result.rows.map(mapMessage) });
});

router.patch("/messages/:id", async (req, res) => {
  const id = Number(req.params.id);
  const currentRes = await query("SELECT * FROM messages WHERE id = $1", [id]);
  if (currentRes.rows.length === 0) {
    return res.status(404).json({ error: "Message not found." });
  }

  const nextStatus = ["unread", "read", "replied", "archived"].includes(
    req.body?.status
  )
    ? req.body.status
    : currentRes.rows[0].status;

  const updated = await query(
    "UPDATE messages SET status = $1 WHERE id = $2 RETURNING *",
    [nextStatus, id]
  );
  return res.json({ message: mapMessage(updated.rows[0]) });
});

router.delete("/messages/:id", async (req, res) => {
  const id = Number(req.params.id);
  const result = await query("DELETE FROM messages WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Message not found." });
  }
  return res.json({ deleted: true });
});

// SETTINGS
router.get("/settings", async (_req, res) => {
  const result = await query("SELECT * FROM settings WHERE id = 1");
  res.json({
    settings: result.rows[0] ? mapSettings(result.rows[0]) : null
  });
});

router.patch("/settings", async (req, res) => {
  const currentRes = await query("SELECT * FROM settings WHERE id = 1");
  const current = currentRes.rows[0];
  const body = req.body || {};

  const updated = await query(
    `UPDATE settings
     SET magazine_name = $1,
         tagline = $2,
         contact_email = $3,
         featured_issue_label = $4,
         allow_public_submissions = $5,
         updated_at = NOW()
     WHERE id = 1
     RETURNING *`,
    [
      body.magazineName !== undefined
        ? String(body.magazineName).trim() || current.magazine_name
        : current.magazine_name,
      body.tagline !== undefined
        ? String(body.tagline).trim()
        : current.tagline,
      body.contactEmail !== undefined
        ? String(body.contactEmail).trim()
        : current.contact_email,
      body.featuredIssueLabel !== undefined
        ? String(body.featuredIssueLabel).trim()
        : current.featured_issue_label,
      body.allowPublicSubmissions !== undefined
        ? Boolean(body.allowPublicSubmissions)
        : current.allow_public_submissions
    ]
  );

  res.json({ settings: mapSettings(updated.rows[0]) });
});

// UPLOADS (Images <= 10 MB, PDFs unlimited)
router.post("/upload", uploadMiddleware.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file provided." });
  }

  const meta = req.file._brandknewMeta;
  if (!meta.isPdf && req.file.size > 10 * 1024 * 1024) {
    await fsPromises.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: "Image file exceeds 10 MB limit." });
  }

  try {
    const stored = await persistUploadedFile(req.file);
    return res.status(201).json({
      url: stored.url,
      filename: stored.filename,
      folder: stored.folder,
      size: stored.size
    });
  } catch (error) {
    await cleanupTempUpload(req.file);
    return res
      .status(500)
      .json({ error: error.message || "Failed to store uploaded file." });
  }
});

router.post("/parse-pdf", uploadMiddleware.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Please choose a PDF file." });
  }

  const meta = req.file._brandknewMeta;
  if (!meta?.isPdf) {
    await fsPromises.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: "Only PDF files can be imported." });
  }

  try {
    const buffer = fs.readFileSync(req.file.path);
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const [{ totalPages, text }, pdfMeta] = await Promise.all([
      extractText(pdf, { mergePages: false }),
      getMeta(pdf).catch(() => ({ info: {} }))
    ]);

    const stored = await persistUploadedFile(req.file);

    const paragraphs = cleanExtractedText(text);
    const rawFilenameTitle = req.file.originalname
      .replace(/\.pdf$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();

    const extractedTitle =
      String(pdfMeta?.info?.Title || "").trim() || rawFilenameTitle;
    const extractedAuthor = String(pdfMeta?.info?.Author || "").trim();
    const excerpt = paragraphs[0]
      ? paragraphs[0].slice(0, 220) +
        (paragraphs[0].length > 220 ? "…" : "")
      : "";

    return res.json({
      pdfUrl: stored.url,
      filename: stored.filename,
      totalPages,
      title: extractedTitle,
      author: extractedAuthor,
      excerpt,
      content: paragraphs.join("\n\n"),
      paragraphCount: paragraphs.length
    });
  } catch (error) {
    await cleanupTempUpload(req.file);
    return res
      .status(400)
      .json({ error: error.message || "Unable to parse PDF." });
  }
});

export default router;
