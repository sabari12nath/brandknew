"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";

export default function AdminSubscribersPage() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [newEmail, setNewEmail] = useState("");
  const [error, setError] = useState("");

  const loadSubscribers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/subscribers", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSubscribers(data.subscribers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscribers();
  }, [loadSubscribers]);

  const filtered = useMemo(() => {
    return subscribers.filter((sub) => {
      if (statusFilter !== "all" && sub.status !== statusFilter) return false;
      if (search.trim()) {
        return sub.email.toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
  }, [subscribers, statusFilter, search]);

  const addSubscriber = async (event) => {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/admin/subscribers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newEmail })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to add subscriber.");
      return;
    }
    setNewEmail("");
    await loadSubscribers();
  };

  const toggleStatus = async (sub) => {
    const nextStatus = sub.status === "active" ? "unsubscribed" : "active";
    const res = await fetch(`/api/admin/subscribers/${sub.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus })
    });
    if (res.ok) await loadSubscribers();
  };

  const deleteSubscriber = async (sub) => {
    if (!window.confirm(`Remove ${sub.email} from subscribers?`)) return;
    const res = await fetch(`/api/admin/subscribers/${sub.id}`, {
      method: "DELETE"
    });
    if (res.ok) await loadSubscribers();
  };

  const exportCsv = () => {
    const rows = [
      ["ID", "Email", "Status", "Subscribed At"],
      ...filtered.map((s) => [s.id, s.email, s.status, s.subscribedAt])
    ];
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "brandknew-subscribers.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Audience &amp; Newsletter</span>
          <h1>Subscribers</h1>
          <p>
            Manage Brandknew newsletter subscribers, track active readers, and
            export mailing lists as CSV.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={exportCsv}
          disabled={filtered.length === 0}
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="admin-panel">
        <form
          onSubmit={addSubscriber}
          className="admin-toolbar"
          style={{ marginBottom: 18 }}
        >
          <div className="admin-toolbar-group" style={{ flex: 1 }}>
            <input
              type="email"
              className="form-control"
              style={{ minHeight: 42, maxWidth: 340 }}
              placeholder="Add subscriber email manually..."
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-sm">
              <Plus size={14} /> Add subscriber
            </button>
          </div>
        </form>

        {error && <div className="admin-alert error">{error}</div>}

        <div className="admin-toolbar">
          <div className="admin-toolbar-group">
            <div className="admin-search-box">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search subscriber email..."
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
              <option value="active">Active</option>
              <option value="unsubscribed">Unsubscribed</option>
            </select>
          </div>

          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            {filtered.length} {filtered.length === 1 ? "subscriber" : "subscribers"}
          </span>
        </div>

        {loading ? (
          <p>Loading subscribers…</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Subscribed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sub) => (
                  <tr key={sub.id}>
                    <td style={{ fontWeight: 600 }}>{sub.email}</td>
                    <td>
                      <span className={`admin-badge ${sub.status}`}>
                        {sub.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>
                      {sub.subscribedAt
                        ? new Date(sub.subscribedAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })
                        : "—"}
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => toggleStatus(sub)}
                        >
                          {sub.status === "active" ? "Unsubscribe" : "Reactivate"}
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          onClick={() => deleteSubscriber(sub)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", padding: 32 }}>
                      No subscribers found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
