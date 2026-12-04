"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { saveAdminToken } from "../../../lib/backendClient";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@brandknew.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Invalid credentials.");
        setLoading(false);
        return;
      }

      if (data.token) {
        saveAdminToken(data.token);
      }

      router.replace("/admin");
    } catch {
      setError("Unable to sign in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <span className="eyebrow">Brandknew Publishing</span>
        <h1>Admin Sign In</h1>
        <p>
          Access the editorial studio to manage stories, magazine editions,
          categories, subscribers, and reader enquiries.
        </p>

        {error && <div className="admin-alert error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="admin-email">Admin email</label>
            <input
              id="admin-email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              className="form-control"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn contact-submit"
            disabled={loading}
          >
            <Lock size={14} />
            {loading ? "Signing in..." : "Enter Editorial Studio"}
            <ArrowRight size={14} />
          </button>
        </form>

        <div className="admin-login-hint">
          Default local credentials: <strong>admin@brandknew.com</strong> /{" "}
          <strong>brandknew2026</strong> (configurable via{" "}
          <code>ADMIN_EMAIL</code> &amp; <code>ADMIN_PASSWORD</code>).
          <div style={{ marginTop: 8 }}>
            <Link href="/" style={{ color: "var(--olive)", fontWeight: 700 }}>
              ← Back to public magazine
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
