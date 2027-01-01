"use client";

import Link from "next/link";
import {
  Instagram,
  Facebook,
  ArrowUpRight,
  ArrowUp
} from "lucide-react";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" className="footer-logo">
              brand<span>knew.</span>
            </Link>

            <p>
              A home for fresh perspectives, thoughtful ideas,
              and stories that deserve to be read.
            </p>

            <div className="footer-socials">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <Instagram size={17} />
              </a>

              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
              >
                <Facebook size={17} />
              </a>
            </div>
          </div>

          <div className="footer-column">
            <h4>Explore</h4>
            <Link href="/editions">Magazine editions</Link>
            <Link href="/explore">All stories</Link>
            <Link href="/bookmarks">Bookmarks</Link>
          </div>

          <div className="footer-column">
            <h4>Brandknew</h4>
            <Link href="/about">Our story</Link>
            <Link href="/contact">Contact</Link>
            <a href="mailto:hello@brandknew.com">
              Email us <ArrowUpRight size={13} />
            </a>
          </div>

          <div className="footer-note">
            <span className="eyebrow">A thought worth sharing</span>
            <h3>
              Good stories
              <br />
              stay with us.
            </h3>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Brandknew. All rights reserved.</span>

          <span className="footer-made">
            Made for Brandknew
          </span>

          <button onClick={scrollToTop} className="back-to-top">
            Back to top <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
