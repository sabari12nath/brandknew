import fs from "fs";
import path from "path";
import express from "express";
import {
  computeReadTime,
  mapArticle,
  mapCategory,
  mapIssue,
  mapSettings,
  query,
  slugify
} from "../db.js";
import { getContentTypeForFile, UPLOADS_ROOT } from "../uploads.js";

const router = express.Router();

router.get("/health", async (_req, res) => {
  try {
    await query("SELECT 1");
    res.json({ ok: true, database: "connected" });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

router.get("/articles", async (_req, res) => {
  try {
    const [articlesRes, settingsRes] = await Promise.all([
      query(
        `SELECT * FROM articles
         WHERE status = 'published'
         ORDER BY created_at DESC, id DESC`
      ),
      query("SELECT * FROM settings WHERE id = 1")
    ]);

    res.json({
      articles: articlesRes.rows.map(mapArticle),
      settings: settingsRes.rows[0] ? mapSettings(settingsRes.rows[0]) : null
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
    const status = body.status === "draft" ? "draft" : "published";

    const paragraphs = Array.isArray(body.content)
      ? body.content.map((p) => String(p).trim()).filter(Boolean)
      : String(body.content || "")
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);

    if (!title) {
      return res.status(400).json({ error: "Story title is required." });
    }

    if (
      status === "published" &&
      (!excerpt || !author || paragraphs.length === 0)
    ) {
      return res
        .status(400)
        .json({ error: "Please complete all required fields." });
    }

    const settingsRes = await query("SELECT * FROM settings WHERE id = 1");
    const allowSubmissions =
      settingsRes.rows[0]?.allow_public_submissions ?? true;

    if (!allowSubmissions && status === "published") {
      return res.status(403).json({
        error: "Public submissions are currently paused by the editor."
      });
    }

    const baseSlug = slugify(title) || `story-${Date.now()}`;
    const existingSlug = await query(
      "SELECT 1 FROM articles WHERE slug = $1 LIMIT 1",
      [baseSlug]
    );
    const slug =
      existingSlug.rows.length > 0 ? `${baseSlug}-${Date.now()}` : baseSlug;

    const featuredIssueRes = await query(
      "SELECT id FROM issues WHERE featured = TRUE ORDER BY id DESC LIMIT 1"
    );
    const issueId = featuredIssueRes.rows[0]?.id || null;

    const dateLabel = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    const finalParagraphs = paragraphs.length > 0 ? paragraphs : [""];
    const readTime = computeReadTime(finalParagraphs);

    const inserted = await query(
      `INSERT INTO articles (slug, title, excerpt, author, category, image, pdf_url, content, date, read_time, featured, status, issue_id, tags)
       VALUES ($1, $2, $3, $4, $5, $6, '', $7::jsonb, $8, $9, FALSE, $10, $11, $12::jsonb)
       RETURNING *`,
      [
        slug,
        title,
        excerpt || "Draft in progress.",
        author || "Brandknew Contributor",
        category,
        image,
        JSON.stringify(finalParagraphs),
        dateLabel,
        readTime,
        status,
        issueId,
        JSON.stringify([category])
      ]
    );

    res.status(201).json({ article: mapArticle(inserted.rows[0]) });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid request body." });
  }
});

router.get("/categories", async (_req, res) => {
  try {
    const result = await query(
      "SELECT * FROM categories ORDER BY sort_order ASC, id ASC"
    );
    res.json({ categories: result.rows.map(mapCategory) });
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to load categories." });
  }
});

router.get("/issues", async (_req, res) => {
  try {
    const result = await query(
      "SELECT * FROM issues WHERE status = 'published' ORDER BY featured DESC, id DESC"
    );
    res.json({ issues: result.rows.map(mapIssue) });
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to load issues." });
  }
});

router.post("/newsletter", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ error: "Please provide a valid email address." });
    }

    const existing = await query(
      "SELECT * FROM subscribers WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );

    if (existing.rows.length > 0) {
      const sub = existing.rows[0];
      if (sub.status === "unsubscribed") {
        const updated = await query(
          "UPDATE subscribers SET status = 'active', subscribed_at = NOW() WHERE id = $1 RETURNING *",
          [sub.id]
        );
        return res.status(201).json({
          alreadySubscribed: false,
          message: "Thank you for subscribing!",
          subscriber: updated.rows[0]
        });
      }

      return res.json({
        alreadySubscribed: true,
        message: "You're already on our reading list."
      });
    }

    const inserted = await query(
      "INSERT INTO subscribers (email, status) VALUES ($1, 'active') RETURNING *",
      [email]
    );

    res.status(201).json({
      alreadySubscribed: false,
      message: "Thank you for subscribing!",
      subscriber: inserted.rows[0]
    });
  } catch {
    res.status(400).json({ error: "Something went wrong. Please try again." });
  }
});

router.post("/contact", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim();
    const subject = String(req.body?.subject || "General enquiry").trim();
    const message = String(req.body?.message || "").trim();

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ error: "Name, email, and message are required." });
    }

    const inserted = await query(
      `INSERT INTO messages (name, email, subject, message, status)
       VALUES ($1, $2, $3, $4, 'unread')
       RETURNING *`,
      [name, email, subject, message]
    );

    res.status(201).json({
      message: "Thank you. Your message has been received.",
      entry: inserted.rows[0]
    });
  } catch {
    res.status(400).json({ error: "Unable to send message." });
  }
});

router.get("/uploads/:folder/:filename", (req, res) => {
  const { folder, filename } = req.params;
  if (folder !== "images" && folder !== "pdfs") {
    return res.status(404).json({ error: "Not found" });
  }
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const folderRoot = path.resolve(UPLOADS_ROOT, folder);
  const resolved = path.resolve(folderRoot, filename);
  if (!resolved.startsWith(folderRoot + path.sep)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ error: "File not found" });
  }

  res.setHeader("Content-Type", getContentTypeForFile(folder, filename));
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  return res.sendFile(resolved);
});

export default router;
