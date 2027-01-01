"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  BookOpen,
  Users,
  Mail,
  FolderTree,
  Star,
  ArrowUpRight,
  Plus
} from "lucide-react";

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !data?.stats) {
    return (
      <div className="admin-panel">
        <p>Loading editorial overview…</p>
      </div>
    );
  }

  const {
    stats,
    featuredArticle,
    featuredIssue,
    recentArticles,
    recentMessages,
    categoryCounts
  } = data;

  const maxCategoryCount = Math.max(
    1,
    ...(categoryCounts || []).map((c) => c.count)
  );

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Publication Command Center</span>
          <h1>Editorial Overview</h1>
          <p>
            Manage published stories, monthly editions, subscribers, and
            reader correspondence from one place.
          </p>
        </div>

        <div className="admin-toolbar-group">
          <Link href="/admin/issues" className="btn btn-outline btn-sm">
            <BookOpen size={14} /> Manage issues
          </Link>
          <Link href="/admin/articles?new=1" className="btn btn-sm">
            <Plus size={14} /> Publish story
          </Link>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Published Stories</span>
            <FileText size={18} />
          </div>
          <div className="admin-stat-value">{stats.publishedCount}</div>
          <div className="admin-stat-sub">
            {stats.draftCount} drafts · {stats.archivedCount} archived
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Magazine Issues</span>
            <BookOpen size={18} />
          </div>
          <div className="admin-stat-value">{stats.issuesCount}</div>
          <div className="admin-stat-sub">
            {stats.publishedIssuesCount} live editions
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Subscribers</span>
            <Users size={18} />
          </div>
          <div className="admin-stat-value">{stats.subscribersCount}</div>
          <div className="admin-stat-sub">
            {stats.totalSubscribersCount} total contacts
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Unread Inbox</span>
            <Mail size={18} />
          </div>
          <div className="admin-stat-value">{stats.unreadMessagesCount}</div>
          <div className="admin-stat-sub">
            {stats.totalMessagesCount} total enquiries
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Categories</span>
            <FolderTree size={18} />
          </div>
          <div className="admin-stat-value">{stats.categoriesCount}</div>
          <div className="admin-stat-sub">Active editorial sections</div>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Editor&apos;s Pick Spotlight</h2>
            <Link href="/admin/articles" className="admin-icon-btn">
              Change pick <ArrowUpRight size={13} />
            </Link>
          </div>

          {featuredArticle ? (
            <div className="admin-spotlight">
              <img src={featuredArticle.image} alt={featuredArticle.title} />
              <div>
                <span className="admin-badge featured">
                  <Star size={11} /> Featured
                </span>
                <h3 style={{ marginTop: 8, fontSize: 19 }}>
                  {featuredArticle.title}
                </h3>
                <p style={{ fontSize: 12, marginTop: 4 }}>
                  By {featuredArticle.author} · {featuredArticle.category} ·{" "}
                  {featuredArticle.readTime}
                </p>
              </div>
            </div>
          ) : (
            <p>No featured story selected.</p>
          )}
        </div>

        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Active Monthly Edition</h2>
            <Link href="/admin/issues" className="admin-icon-btn">
              Manage editions <ArrowUpRight size={13} />
            </Link>
          </div>

          {featuredIssue ? (
            <div className="admin-spotlight">
              <img
                src={featuredIssue.coverImage}
                alt={featuredIssue.title}
              />
              <div>
                <span className="admin-badge published">
                  {featuredIssue.issueNumber}
                </span>
                <h3 style={{ marginTop: 8, fontSize: 19 }}>
                  {featuredIssue.title}
                </h3>
                <p style={{ fontSize: 12, marginTop: 4 }}>
                  {featuredIssue.monthYear} ·{" "}
                  {featuredIssue.flipbookUrl
                    ? "FlipBook attached"
                    : "No FlipBook link yet"}
                </p>
              </div>
            </div>
          ) : (
            <p>No active issue configured.</p>
          )}
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Recent Stories</h2>
            <Link href="/admin/articles" className="admin-icon-btn">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Story</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentArticles.map((article) => (
                  <tr key={article.id}>
                    <td>
                      <div className="admin-story-title">{article.title}</div>
                      <div className="admin-story-sub">{article.author}</div>
                    </td>
                    <td>{article.category}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          article.status || "published"
                        }`}
                      >
                        {article.status || "published"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Stories by Category</h2>
            <Link href="/admin/categories" className="admin-icon-btn">
              Edit sections <ArrowUpRight size={13} />
            </Link>
          </div>

          {(categoryCounts || []).map((cat) => (
            <div key={cat.name} className="admin-bar-row">
              <div className="admin-bar-label">
                <span>{cat.name}</span>
                <span>{cat.count} stories</span>
              </div>
              <div className="admin-bar-track">
                <div
                  className="admin-bar-fill"
                  style={{
                    width: `${Math.round((cat.count / maxCategoryCount) * 100)}%`
                  }}
                />
              </div>
            </div>
          ))}

          <div
            className="admin-panel-head"
            style={{ marginTop: 26, marginBottom: 14 }}
          >
            <h2>Latest Inbox</h2>
            <Link href="/admin/messages" className="admin-icon-btn">
              Open inbox <ArrowUpRight size={13} />
            </Link>
          </div>

          {recentMessages.length === 0 ? (
            <p style={{ fontSize: 12 }}>No reader enquiries yet.</p>
          ) : (
            recentMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border)"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 600
                  }}
                >
                  <span>
                    {msg.name} — {msg.subject}
                  </span>
                  <span className={`admin-badge ${msg.status}`}>
                    {msg.status}
                  </span>
                </div>
                <p style={{ fontSize: 11, marginTop: 3 }}>{msg.email}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
