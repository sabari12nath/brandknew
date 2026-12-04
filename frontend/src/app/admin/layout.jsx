"use client";

import "./admin.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  FolderTree,
  Users,
  Mail,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Plus
} from "lucide-react";
import { clearAdminToken } from "../../lib/backendClient";

const navItems = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Stories", href: "/admin/articles", icon: FileText },
  { label: "Issues & Editions", href: "/admin/issues", icon: BookOpen },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Subscribers", href: "/admin/subscribers", icon: Users },
  { label: "Inbox", href: "/admin/messages", icon: Mail },
  { label: "Settings", href: "/admin/settings", icon: Settings }
];

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/admin/login";

  const [checking, setChecking] = useState(!isLoginPage);
  const [adminEmail, setAdminEmail] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }

    let active = true;

    const verifySession = async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;

        if (!data.authenticated) {
          router.replace("/admin/login");
          return;
        }

        setAdminEmail(data.email || "admin@brandknew.com");
        setChecking(false);
      } catch {
        if (active) {
          router.replace("/admin/login");
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [isLoginPage, router]);

  const handleLogout = async () => {
    clearAdminToken();
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card text-center">
          <span className="eyebrow">Brandknew Editorial</span>
          <h2>Loading studio…</h2>
        </div>
      </div>
    );
  }

  const activeNav =
    navItems.find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname?.startsWith(item.href)
    ) || navItems[0];

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div>
          <div className="admin-brand-wrap">
            <Link
              href="/admin"
              className="admin-brand"
              onClick={() => setSidebarOpen(false)}
            >
              brand<span>knew.</span>
            </Link>
            <span className="admin-brand-tag">Editorial Admin</span>
          </div>

          <nav className="admin-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname?.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`admin-nav-link ${isActive ? "active" : ""}`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <Link href="/" target="_blank" className="admin-side-btn">
            <ExternalLink size={15} />
            <span>View live magazine</span>
          </Link>

          <button
            type="button"
            className="admin-side-btn"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main-wrap">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle admin menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span className="admin-topbar-title">{activeNav.label}</span>
          </div>

          <div className="admin-topbar-right">
            {adminEmail && (
              <span className="admin-user-pill">{adminEmail}</span>
            )}
            <Link href="/admin/articles?new=1" className="btn btn-sm">
              <Plus size={14} /> New story
            </Link>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
