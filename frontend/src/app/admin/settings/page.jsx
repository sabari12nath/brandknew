"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    magazineName: "Brandknew",
    tagline: "An independent editorial space",
    contactEmail: "hello@brandknew.com",
    featuredIssueLabel: "ISSUE NO. 01",
    allowPublicSubmissions: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) {
          setForm(data.settings);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setStatus("");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      if (res.ok) {
        setStatus("Publication settings saved and synced.");
        window.dispatchEvent(new Event("articlesUpdated"));
      } else {
        setStatus("Unable to save settings.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Magazine Configuration</span>
          <h1>Publication Settings</h1>
          <p>
            Configure editorial identity, homepage hero issue label, and
            contributor submission access.
          </p>
        </div>
      </div>

      <div className="admin-panel" style={{ maxWidth: 720 }}>
        {loading ? (
          <p>Loading settings…</p>
        ) : (
          <form onSubmit={handleSave}>
            {status && <div className="admin-alert success">{status}</div>}

            <div className="form-group">
              <label htmlFor="set-name">Magazine Name</label>
              <input
                id="set-name"
                className="form-control"
                value={form.magazineName}
                onChange={(e) =>
                  setForm({ ...form, magazineName: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="set-tagline">Homepage Eyebrow Tagline</label>
              <input
                id="set-tagline"
                className="form-control"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="set-issue">Active Hero Issue Label</label>
              <input
                id="set-issue"
                className="form-control"
                value={form.featuredIssueLabel}
                onChange={(e) =>
                  setForm({ ...form, featuredIssueLabel: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="set-email">Editorial Contact Email</label>
              <input
                id="set-email"
                type="email"
                className="form-control"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="admin-checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(form.allowPublicSubmissions)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      allowPublicSubmissions: e.target.checked
                    })
                  }
                />
                Allow public contributors to publish from /write
              </label>
            </div>

            <button type="submit" className="btn btn-sm" disabled={saving}>
              <Save size={14} /> {saving ? "Saving..." : "Save Settings"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
