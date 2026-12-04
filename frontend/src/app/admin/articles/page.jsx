"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Star,
  ExternalLink,
  X,
  CheckCircle2,
  Archive,
  Upload,
  FileUp,
  FileText
} from "lucide-react";
import { buildApiUrl, getAdminAuthHeaders } from "../../../lib/backendClient";

const EMPTY_FORM = {
  id: null,
  title: "",
  slug: "",
  author: "",
  category: "Lifestyle",
  issueId: "",
  image: "",
  pdfUrl: "",
  excerpt: "",
  content: "",
  tags: "",
  status: "published",
  featured: false
};

function ArticlesManagerContent() {
  const searchParams = useSearchParams();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [importNote, setImportNote] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/articles", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles || []);
        setCategories(data.categories || []);
        setIssues(data.issues || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setForm({
        ...EMPTY_FORM,
        category: categories[0]?.name || "Lifestyle"
      });
      setModalOpen(true);
    }
  }, [searchParams, categories]);

  const filtered = useMemo(() => {
    return articles.filter((item) => {
      const status = item.status || "published";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return [item.title, item.author, item.slug, item.category]
          .join(" ")
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [articles, statusFilter, categoryFilter, search]);

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.name || "Lifestyle",
      issueId: issues[0]?.id ? String(issues[0].id) : ""
    });
    setFeedback("");
    setImportNote("");
    setModalOpen(true);
  };

  const openEdit = (article) => {
    setForm({
      id: article.id,
      title: article.title || "",
      slug: article.slug || "",
      author: article.author || "",
      category: article.category || "Lifestyle",
      issueId: article.issueId ? String(article.issueId) : "",
      image: article.image || "",
      pdfUrl: article.pdfUrl || "",
      excerpt: article.excerpt || "",
      content: Array.isArray(article.content)
        ? article.content.join("\n\n")
        : String(article.content || ""),
      tags: Array.isArray(article.tags) ? article.tags.join(", ") : "",
      status: article.status || "published",
      featured: Boolean(article.featured)
    });
    setFeedback("");
    setImportNote("");
    setModalOpen(true);
  };

  const uploadFile = async (file, kind) => {
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);

    const res = await fetch(buildApiUrl("/api/admin/upload", { direct: true }), {
      method: "POST",
      credentials: "include",
      headers: getAdminAuthHeaders(),
      body
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Upload failed.");
    }
    return data.url;
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingImage(true);
    setFeedback("");
    try {
      const url = await uploadFile(file, "image");
      setForm((prev) => ({ ...prev, image: url }));
    } catch (error) {
      setFeedback(error.message || "Unable to upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePdfAttachUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPdf(true);
    setFeedback("");
    try {
      const url = await uploadFile(file, "pdf");
      setForm((prev) => ({ ...prev, pdfUrl: url }));
    } catch (error) {
      setFeedback(error.message || "Unable to upload PDF.");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handlePdfImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImportingPdf(true);
    setFeedback("");
    setImportNote("");

    try {
      const body = new FormData();
      body.append("file", file);

      const res = await fetch(
        buildApiUrl("/api/admin/parse-pdf", { direct: true }),
        {
          method: "POST",
          credentials: "include",
          headers: getAdminAuthHeaders(),
          body
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Unable to import PDF.");
        return;
      }

      setForm((prev) => ({
        ...prev,
        title: prev.title || data.title || "",
        author: prev.author || data.author || "",
        excerpt: prev.excerpt || data.excerpt || "",
        content: data.content || prev.content,
        pdfUrl: data.pdfUrl || prev.pdfUrl
      }));

      setImportNote(
        `Imported ${data.totalPages || 1} page(s) (${data.paragraphCount || 0} paragraphs) and attached PDF.`
      );
    } catch {
      setFeedback("Unable to extract text from that PDF.");
    } finally {
      setImportingPdf(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback("");

    const payload = {
      ...form,
      issueId: form.issueId ? Number(form.issueId) : null
    };

    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(
        isEdit ? `/api/admin/articles/${form.id}` : "/api/admin/articles",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Unable to save story.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await loadData();
      window.dispatchEvent(new Event("articlesUpdated"));
    } catch {
      setFeedback("Network error while saving story.");
    } finally {
      setSaving(false);
    }
  };

  const quickPatch = async (id, patch) => {
    const res = await fetch(`/api/admin/articles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });
    if (res.ok) {
      await loadData();
      window.dispatchEvent(new Event("articlesUpdated"));
    }
  };

  const handleDelete = async (article) => {
    if (!window.confirm(`Delete "${article.title}" permanently?`)) return;
    const res = await fetch(`/api/admin/articles/${article.id}`, {
      method: "DELETE"
    });
    if (res.ok) {
      await loadData();
      window.dispatchEvent(new Event("articlesUpdated"));
    }
  };

  const wordCount = form.content.trim()
    ? form.content.trim().split(/\s+/).length
    : 0;

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Editorial Management</span>
          <h1>Stories &amp; Articles</h1>
          <p>
            Create, edit, publish, import from PDF, assign magazine issues, and
            set the Editor&apos;s Pick.
          </p>
        </div>

        <button type="button" className="btn btn-sm" onClick={openNew}>
          <Plus size={14} /> New story
        </button>
      </div>

      <div className="admin-panel">
        <div className="admin-toolbar">
          <div className="admin-toolbar-group">
            <div className="admin-search-box">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search title, author, slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="admin-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>

            <select
              className="admin-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            Showing {filtered.length} of {articles.length} stories
          </span>
        </div>

        {loading ? (
          <p>Loading stories…</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Story</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((article) => {
                  const status = article.status || "published";
                  return (
                    <tr key={article.id}>
                      <td>
                        <div className="admin-story-cell">
                          <img
                            src={article.image}
                            alt={article.title}
                            className="admin-thumb"
                          />
                          <div>
                            <div className="admin-story-title">
                              {article.title}
                            </div>
                            <div className="admin-story-sub">
                              By {article.author} · {article.readTime}
                              {article.featured ? " · Editor's Pick" : ""}
                              {article.pdfUrl ? " · PDF attached" : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{article.category}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <span className={`admin-badge ${status}`}>
                            {status}
                          </span>
                          {article.featured && (
                            <span className="admin-badge featured">
                              <Star size={10} /> Pick
                            </span>
                          )}
                          {article.pdfUrl && (
                            <span className="admin-badge read">
                              <FileText size={10} /> PDF
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: "var(--muted)" }}>
                        {article.date}
                      </td>
                      <td>
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => openEdit(article)}
                          >
                            <Edit3 size={13} /> Edit
                          </button>

                          <button
                            type="button"
                            className={`admin-icon-btn ${
                              article.featured ? "primary" : ""
                            }`}
                            onClick={() =>
                              quickPatch(article.id, {
                                featured: !article.featured
                              })
                            }
                            title="Set as Editor's Pick"
                          >
                            <Star size={13} />
                          </button>

                          {status !== "published" ? (
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() =>
                                quickPatch(article.id, { status: "published" })
                              }
                              title="Publish story"
                            >
                              <CheckCircle2 size={13} /> Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() =>
                                quickPatch(article.id, { status: "draft" })
                              }
                              title="Move to drafts"
                            >
                              Draft
                            </button>
                          )}

                          {status !== "archived" && (
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() =>
                                quickPatch(article.id, {
                                  status: "archived",
                                  featured: false
                                })
                              }
                              title="Archive story"
                            >
                              <Archive size={13} />
                            </button>
                          )}

                          {status === "published" && (
                            <Link
                              href={`/article/${article.slug}`}
                              target="_blank"
                              className="admin-icon-btn"
                              title="View on live site"
                            >
                              <ExternalLink size={13} />
                            </Link>
                          )}

                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            onClick={() => handleDelete(article)}
                            title="Delete story"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: 32 }}>
                      No stories match your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2>{form.id ? "Edit Story" : "Create New Story"}</h2>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setModalOpen(false)}
              >
                <X size={15} /> Close
              </button>
            </div>

            <div className="admin-import-banner">
              <div>
                <strong>Have a story ready as a PDF?</strong>
                <span>
                  Import text directly from a PDF to auto-fill the article and
                  attach the PDF download.
                </span>
              </div>
              <label className="admin-upload-btn" style={{ minHeight: 38 }}>
                <FileUp size={14} />
                {importingPdf ? "Extracting PDF..." : "Import from PDF"}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfImport}
                  disabled={importingPdf}
                />
              </label>
            </div>

            {importNote && <div className="admin-alert success">{importNote}</div>}
            {feedback && <div className="admin-alert error">{feedback}</div>}

            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                <div className="form-group admin-form-full">
                  <label htmlFor="story-title">Headline *</label>
                  <input
                    id="story-title"
                    className="form-control"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="story-author">Author *</label>
                  <input
                    id="story-author"
                    className="form-control"
                    value={form.author}
                    onChange={(e) =>
                      setForm({ ...form, author: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="story-slug">URL Slug (optional)</label>
                  <input
                    id="story-slug"
                    className="form-control"
                    placeholder="auto-generated-from-title"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="story-category">Category</label>
                  <select
                    id="story-category"
                    className="form-control"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="story-issue">Magazine Issue</label>
                  <select
                    id="story-issue"
                    className="form-control"
                    value={form.issueId}
                    onChange={(e) =>
                      setForm({ ...form, issueId: e.target.value })
                    }
                  >
                    <option value="">Unassigned</option>
                    {issues.map((issue) => (
                      <option key={issue.id} value={issue.id}>
                        {issue.issueNumber} — {issue.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="story-status">Status</label>
                  <select
                    id="story-status"
                    className="form-control"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="story-tags">Tags (comma-separated)</label>
                  <input
                    id="story-tags"
                    className="form-control"
                    placeholder="Branding, Culture, Design"
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  />
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="story-image">Cover Image (URL or Upload)</label>
                  <div className="admin-upload-row">
                    <input
                      id="story-image"
                      className="form-control"
                      placeholder="https://images.unsplash.com/... or upload"
                      value={form.image}
                      onChange={(e) =>
                        setForm({ ...form, image: e.target.value })
                      }
                    />
                    <label className="admin-upload-btn">
                      <Upload size={14} />
                      {uploadingImage ? "Uploading..." : "Upload Image"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                      />
                    </label>
                  </div>
                  {form.image && (
                    <img
                      src={form.image}
                      alt="Cover preview"
                      className="admin-preview-img"
                    />
                  )}
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="story-pdf">
                    Attached PDF Edition / Download (optional)
                  </label>
                  <div className="admin-upload-row">
                    <input
                      id="story-pdf"
                      className="form-control"
                      placeholder="Upload a PDF or paste PDF URL"
                      value={form.pdfUrl}
                      onChange={(e) =>
                        setForm({ ...form, pdfUrl: e.target.value })
                      }
                    />
                    <label className="admin-upload-btn">
                      <FileUp size={14} />
                      {uploadingPdf ? "Uploading..." : "Upload PDF"}
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handlePdfAttachUpload}
                        disabled={uploadingPdf}
                      />
                    </label>
                  </div>
                  {form.pdfUrl && (
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        marginTop: 8,
                        fontSize: 12
                      }}
                    >
                      <a
                        href={form.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "var(--olive)", fontWeight: 600 }}
                      >
                        Open attached PDF ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, pdfUrl: "" })}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#8f2d2d",
                          fontSize: 12,
                          fontWeight: 600
                        }}
                      >
                        Remove PDF
                      </button>
                    </div>
                  )}
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="story-excerpt">Excerpt / Lead *</label>
                  <textarea
                    id="story-excerpt"
                    className="form-control"
                    style={{ minHeight: 86 }}
                    value={form.excerpt}
                    onChange={(e) =>
                      setForm({ ...form, excerpt: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="story-content">
                    Story Content (separate paragraphs with a blank line) ·{" "}
                    {wordCount} words
                  </label>
                  <textarea
                    id="story-content"
                    className="form-control"
                    style={{ minHeight: 220 }}
                    value={form.content}
                    onChange={(e) =>
                      setForm({ ...form, content: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="admin-form-full">
                  <label className="admin-checkbox-row">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) =>
                        setForm({ ...form, featured: e.target.checked })
                      }
                    />
                    Feature as Editor&apos;s Pick on Homepage
                  </label>
                </div>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm"
                  disabled={saving}
                >
                  {saving ? "Saving..." : form.id ? "Save Changes" : "Create Story"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminArticlesPage() {
  return (
    <Suspense fallback={<div className="admin-panel">Loading stories…</div>}>
      <ArticlesManagerContent />
    </Suspense>
  );
}
