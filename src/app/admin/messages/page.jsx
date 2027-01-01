"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, Search, Trash2, Check, Archive } from "lucide-react";

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const filtered = useMemo(() => {
    return messages.filter((msg) => {
      if (statusFilter !== "all" && msg.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return [msg.name, msg.email, msg.subject, msg.message]
          .join(" ")
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [messages, statusFilter, search]);

  const updateStatus = async (id, status) => {
    const res = await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) =>
        prev.map((item) => (item.id === id ? data.message : item))
      );
      if (selected?.id === id) {
        setSelected(data.message);
      }
    }
  };

  const openMessage = (msg) => {
    setSelected(msg);
    if (msg.status === "unread") {
      updateStatus(msg.id, "read");
    }
  };

  const deleteMessage = async (msg) => {
    if (!window.confirm(`Delete message from ${msg.name}?`)) return;
    const res = await fetch(`/api/admin/messages/${msg.id}`, {
      method: "DELETE"
    });
    if (res.ok) {
      if (selected?.id === msg.id) setSelected(null);
      await loadMessages();
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Reader &amp; Contributor Correspondence</span>
          <h1>Editorial Inbox</h1>
          <p>
            Review contact enquiries, contributor pitches, and partnership
            requests submitted on the website.
          </p>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-toolbar">
            <div className="admin-search-box" style={{ minWidth: 200, flex: 1 }}>
              <Search size={15} />
              <input
                type="search"
                placeholder="Search messages..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="admin-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
              <option value="replied">Replied</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {loading ? (
            <p>Loading messages…</p>
          ) : filtered.length === 0 ? (
            <p style={{ padding: "24px 0" }}>No enquiries in this view.</p>
          ) : (
            <div>
              {filtered.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => openMessage(msg)}
                  style={{
                    padding: "14px 12px",
                    borderBottom: "1px solid var(--border)",
                    cursor: "pointer",
                    background:
                      selected?.id === msg.id ? "var(--cream)" : "transparent"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>{msg.name}</strong>
                    <span className={`admin-badge ${msg.status}`}>
                      {msg.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--olive)" }}>
                    {msg.subject}
                  </div>
                  <p style={{ fontSize: 11, marginTop: 4 }}>
                    {msg.message.slice(0, 95)}
                    {msg.message.length > 95 ? "…" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Message Details</h2>
          </div>

          {!selected ? (
            <p style={{ fontSize: 13 }}>
              Select an enquiry from the inbox list to read and respond.
            </p>
          ) : (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "start",
                  gap: 12,
                  marginBottom: 16
                }}
              >
                <div>
                  <span className={`admin-badge ${selected.status}`}>
                    {selected.status}
                  </span>
                  <h3 style={{ fontSize: 22, marginTop: 10 }}>
                    {selected.subject}
                  </h3>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    From <strong>{selected.name}</strong> ({selected.email})
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                    {selected.createdAt
                      ? new Date(selected.createdAt).toLocaleString()
                      : ""}
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: 18,
                  background: "var(--cream)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  whiteSpace: "pre-wrap",
                  fontSize: 13,
                  lineHeight: 1.8,
                  marginBottom: 20
                }}
              >
                {selected.message}
              </div>

              <div className="admin-actions">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    `Re: ${selected.subject}`
                  )}`}
                  onClick={() => updateStatus(selected.id, "replied")}
                  className="btn btn-sm"
                >
                  <Mail size={14} /> Reply via Email
                </a>

                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => updateStatus(selected.id, "replied")}
                >
                  <Check size={13} /> Mark Replied
                </button>

                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => updateStatus(selected.id, "archived")}
                >
                  <Archive size={13} /> Archive
                </button>

                <button
                  type="button"
                  className="admin-icon-btn danger"
                  onClick={() => deleteMessage(selected)}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
