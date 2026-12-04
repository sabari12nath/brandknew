"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Star,
  ExternalLink,
  X,
  Upload,
  FileUp,
  FileText
} from "lucide-react";
import { buildApiUrl, getAdminAuthHeaders } from "../../../lib/backendClient";

const EMPTY_ISSUE = {
  id: null,
  issueNumber: "",
  title: "",
  monthYear: "",
  coverImage: "",
  flipbookUrl: "",
  pdfUrl: "",
  description: "",
  status: "published",
  featured: false
};

export default function AdminIssuesPage() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ISSUE);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [error, setError] = useState("");

  const loadIssues = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/issues", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setIssues(data.issues || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const openNew = () => {
    const nextNum = String(issues.length + 1).padStart(2, "0");
    setForm({
      ...EMPTY_ISSUE,
      issueNumber: `ISSUE NO. ${nextNum}`
    });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (issue) => {
    setForm({
      id: issue.id,
      issueNumber: issue.issueNumber || "",
      title: issue.title || "",
      monthYear: issue.monthYear || "",
      coverImage: issue.coverImage || "",
      flipbookUrl: issue.flipbookUrl || "",
      pdfUrl: issue.pdfUrl || "",
      description: issue.description || "",
      status: issue.status || "published",
      featured: Boolean(issue.featured)
    });
    setError("");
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

  const handleCoverUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingCover(true);
    setError("");
    try {
      const url = await uploadFile(file, "image");
      setForm((prev) => ({ ...prev, coverImage: url }));
    } catch (err) {
      setError(err.message || "Unable to upload cover image.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handlePdfUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPdf(true);
    setError("");
    try {
      const url = await uploadFile(file, "pdf");
      setForm((prev) => ({ ...prev, pdfUrl: url }));
    } catch (err) {
      setError(err.message || "Unable to upload PDF.");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(
        isEdit ? `/api/admin/issues/${form.id}` : "/api/admin/issues",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save issue.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await loadIssues();
      window.dispatchEvent(new Event("articlesUpdated"));
    } catch {
      setError("Network error while saving issue.");
    } finally {
      setSaving(false);
    }
  };

  const setFeatured = async (issue) => {
    const res = await fetch(`/api/admin/issues/${issue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: true })
    });
    if (res.ok) {
      await loadIssues();
      window.dispatchEvent(new Event("articlesUpdated"));
    }
  };

  const handleDelete = async (issue) => {
    if (!window.confirm(`Delete ${issue.issueNumber} ("${issue.title}")?`)) {
      return;
    }
    const res = await fetch(`/api/admin/issues/${issue.id}`, {
      method: "DELETE"
    });
    if (res.ok) {
      await loadIssues();
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Monthly Editions &amp; FlipBooks</span>
          <h1>Magazine Issues</h1>
          <p>
            Organize monthly Brandknew editions, upload issue PDFs, attach
            FlipBook links, and set the active cover issue label.
          </p>
        </div>

        <button type="button" className="btn btn-sm" onClick={openNew}>
          <Plus size={14} /> New edition
        </button>
      </div>

      {loading ? (
        <div className="admin-panel">Loading editions…</div>
      ) : (
        <div className="admin-cards-grid">
          {issues.map((issue) => (
            <div key={issue.id} className="admin-issue-card">
              <div className="admin-issue-cover">
                <img src={issue.coverImage} alt={issue.title} />
              </div>

              <div className="admin-issue-body">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap"
                  }}
                >
                  <span className={`admin-badge ${issue.status}`}>
                    {issue.issueNumber} · {issue.status}
                  </span>
                  {issue.featured && (
                    <span className="admin-badge featured">
                      <Star size={10} /> Active
                    </span>
                  )}
                </div>

                <h3>{issue.title}</h3>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--muted)",
                    marginBottom: 10
                  }}
                >
                  {issue.monthYear} · {issue.articleCount || 0} stories assigned
                </div>

                <p>{issue.description || "No editorial summary yet."}</p>

                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => openEdit(issue)}
                  >
                    <Edit3 size={13} /> Edit
                  </button>

                  {!issue.featured && (
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => setFeatured(issue)}
                    >
                      <Star size={13} /> Set active
                    </button>
                  )}

                  {issue.pdfUrl && (
                    <a
                      href={issue.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="admin-icon-btn"
                    >
                      <FileText size={13} /> Read PDF
                    </a>
                  )}

                  {issue.flipbookUrl && (
                    <a
                      href={issue.flipbookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="admin-icon-btn"
                    >
                      <ExternalLink size={13} /> FlipBook
                    </a>
                  )}

                  <button
                    type="button"
                    className="admin-icon-btn danger"
                    onClick={() => handleDelete(issue)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2>{form.id ? "Edit Magazine Edition" : "New Magazine Edition"}</h2>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setModalOpen(false)}
              >
                <X size={15} /> Close
              </button>
            </div>

            {error && <div className="admin-alert error">{error}</div>}

            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                <div className="form-group">
                  <label htmlFor="issue-number">Issue Label *</label>
                  <input
                    id="issue-number"
                    className="form-control"
                    placeholder="ISSUE NO. 02"
                    value={form.issueNumber}
                    onChange={(e) =>
                      setForm({ ...form, issueNumber: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="issue-month">Month &amp; Year *</label>
                  <input
                    id="issue-month"
                    className="form-control"
                    placeholder="January 2027"
                    value={form.monthYear}
                    onChange={(e) =>
                      setForm({ ...form, monthYear: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="issue-title">Edition Title *</label>
                  <input
                    id="issue-title"
                    className="form-control"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="issue-status">Status</label>
                  <select
                    id="issue-status"
                    className="form-control"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="issue-flipbook">FlipBook URL (optional)</label>
                  <input
                    id="issue-flipbook"
                    className="form-control"
                    placeholder="https://..."
                    value={form.flipbookUrl}
                    onChange={(e) =>
                      setForm({ ...form, flipbookUrl: e.target.value })
                    }
                  />
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="issue-pdf">
                    Magazine Edition PDF (Upload or URL)
                  </label>
                  <div className="admin-upload-row">
                    <input
                      id="issue-pdf"
                      className="form-control"
                      placeholder="Upload the monthly edition PDF..."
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
                        onChange={handlePdfUpload}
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
                        Open edition PDF ↗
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
                  <label htmlFor="issue-cover">
                    Cover Image (URL or Upload)
                  </label>
                  <div className="admin-upload-row">
                    <input
                      id="issue-cover"
                      className="form-control"
                      placeholder="https://images.unsplash.com/... or upload"
                      value={form.coverImage}
                      onChange={(e) =>
                        setForm({ ...form, coverImage: e.target.value })
                      }
                    />
                    <label className="admin-upload-btn">
                      <Upload size={14} />
                      {uploadingCover ? "Uploading..." : "Upload Cover"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        disabled={uploadingCover}
                      />
                    </label>
                  </div>
                  {form.coverImage && (
                    <img
                      src={form.coverImage}
                      alt="Cover preview"
                      className="admin-preview-img"
                    />
                  )}
                </div>

                <div className="form-group admin-form-full">
                  <label htmlFor="issue-desc">Editorial Summary</label>
                  <textarea
                    id="issue-desc"
                    className="form-control"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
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
                    Set as Active Featured Issue on Homepage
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
                  {saving ? "Saving..." : "Save Edition"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
