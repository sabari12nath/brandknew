"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Bookmark, PenLine } from "lucide-react";

const links = [
  { label: "Home", path: "/" },
  { label: "Explore", path: "/explore" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" }
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="nav-container">
        <Link href="/" className="brand-logo" onClick={closeMenu}>
          brand<span>knew.</span>
        </Link>

        <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          {links.map((link) => {
            const isActive =
              link.path === "/"
                ? pathname === "/"
                : pathname === link.path ||
                  pathname?.startsWith(`${link.path}/`);

            return (
              <Link
                key={link.path}
                href={link.path}
                onClick={closeMenu}
                className={isActive ? "nav-link active" : "nav-link"}
              >
                {link.label}
              </Link>
            );
          })}

          <Link
            href="/bookmarks"
            className="nav-mobile-link"
            onClick={closeMenu}
          >
            <Bookmark size={15} /> Bookmarks
          </Link>

          <Link
            href="/write"
            className="nav-write-mobile"
            onClick={closeMenu}
          >
            <PenLine size={15} /> Start writing
          </Link>
        </nav>

        <div className="nav-actions">
          <Link href="/bookmarks" className="nav-bookmark" aria-label="Bookmarks">
            <Bookmark size={18} strokeWidth={1.7} />
          </Link>

          <Link href="/write" className="btn nav-write">
            <PenLine size={15} />
            Write a story
          </Link>
        </div>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
    </header>
  );
}
