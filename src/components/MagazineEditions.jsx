"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  X
} from "lucide-react";
import { useIssues } from "../data/useArticles";
import { buildApiUrl } from "../lib/backendClient";

export function resolveIssuePdfUrl(pdfUrl) {
  const raw = String(pdfUrl || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return buildApiUrl(raw, { direct: true });
}

export default function MagazineEditions({
  mode = "home",
  initialIssueId = null
}) {
  const { issues } = useIssues();
  const pdfIssues = useMemo(
    () => issues.filter((issue) => Boolean(issue.pdfUrl || issue.flipbookUrl)),
    [issues]
  );
  const displayIssues = pdfIssues.length > 0 ? pdfIssues : issues;

  const [activeIssue, setActiveIssue] = useState(null);
  const [modalIssue, setModalIssue] = useState(null);

  useEffect(() => {
    if (displayIssues.length === 0) return;
    if (initialIssueId) {
      const match = displayIssues.find(
        (item) => String(item.id) === String(initialIssueId)
      );
      if (match) {
        setActiveIssue(match);
        return;
      }
    }
    setActiveIssue((prev) => {
      if (prev && displayIssues.some((item) => item.id === prev.id)) {
        return displayIssues.find((item) => item.id === prev.id) || displayIssues[0];
      }
      return displayIssues[0];
    });
  }, [displayIssues, initialIssueId]);

  useEffect(() => {
    if (!modalIssue) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setModalIssue(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalIssue]);

  if (displayIssues.length === 0) {
    return null;
  }

  const featuredIssue = displayIssues[0];
  const selectedIssue = activeIssue || featuredIssue;
  const selectedPdfUrl = resolveIssuePdfUrl(selectedIssue?.pdfUrl);
  const featuredPdfUrl = resolveIssuePdfUrl(featuredIssue?.pdfUrl);

  const openReader = (issue) => {
    if (mode === "full") {
      setActiveIssue(issue);
      const readerEl = document.getElementById("edition-pdf-reader");
      if (readerEl) {
        readerEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      setModalIssue(issue);
    }
  };

  return (
    <section
      className={`editions-section section ${mode === "full" ? "editions-page-section" : ""}`}
      aria-label="BrandKnew Magazine Editions"
    >
      <div className="container">
        {mode === "home" ? (
          <div className="section-heading">
            <div>
              <span className="eyebrow">Monthly Digital Editions</span>
              <h2 className="section-title">Read the BrandKnew Magazine</h2>
              <p className="section-description">
                Browse our monthly curated editions on branding, creativity,
                design, and consumer culture—readable directly online or downloadable as PDF.
              </p>
            </div>
            <Link href="/editions" className="btn-text">
              All {displayIssues.length} editions <ArrowRight size={15} />
            </Link>
          </div>
        ) : null}

        {mode === "home" && featuredIssue && (
          <div className="edition-featured-card">
            <div className="edition-featured-cover">
              <img
                src={featuredIssue.coverImage}
                alt={`${featuredIssue.issueNumber} — ${featuredIssue.title}`}
              />
              <span className="edition-cover-badge">
                {featuredIssue.featured ? "Latest Edition" : featuredIssue.monthYear}
              </span>
            </div>

            <div className="edition-featured-body">
              <div className="edition-meta-row">
                <span className="article-category">
                  {featuredIssue.issueNumber}
                </span>
                <span className="edition-month">{featuredIssue.monthYear}</span>
              </div>

              <h3>{featuredIssue.title}</h3>
              <p>{featuredIssue.description}</p>

              <div className="edition-actions">
                {featuredPdfUrl && (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => openReader(featuredIssue)}
                    >
                      <BookOpen size={15} />
                      Read PDF Magazine
                    </button>

                    <a
                      href={featuredPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline"
                    >
                      <ExternalLink size={15} />
                      Open Fullscreen
                    </a>

                    <a
                      href={featuredPdfUrl}
                      download
                      className="btn btn-outline"
                    >
                      <Download size={15} />
                      Download
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {mode === "full" && selectedIssue && selectedPdfUrl && (
          <div id="edition-pdf-reader" className="edition-reader-panel">
            <div className="edition-reader-bar">
              <div>
                <span className="edition-reader-kicker">
                  {selectedIssue.issueNumber} · {selectedIssue.monthYear}
                </span>
                <h2>{selectedIssue.title}</h2>
              </div>

              <div className="edition-reader-actions">
                <a
                  href={selectedPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                >
                  <ExternalLink size={14} />
                  Open in New Tab
                </a>
                <a href={selectedPdfUrl} download className="btn">
                  <Download size={14} />
                  Download PDF
                </a>
              </div>
            </div>

            <div className="edition-pdf-viewport">
              <iframe
                key={selectedPdfUrl}
                src={`${selectedPdfUrl}#view=FitH`}
                title={`${selectedIssue.issueNumber} — ${selectedIssue.title}`}
                className="edition-pdf-frame"
              />
            </div>

            <p className="edition-reader-hint">
              On mobile or if your browser blocks inline PDF previews, tap{" "}
              <a href={selectedPdfUrl} target="_blank" rel="noreferrer">
                Open in New Tab
              </a>{" "}
              or{" "}
              <a href={selectedPdfUrl} download>
                Download PDF
              </a>
              .
            </p>
          </div>
        )}

        <div className="editions-shelf-heading">
          <span>
            {mode === "home" ? "Recent & Archive Editions" : "Choose an Edition"}
          </span>
          <span>{displayIssues.length} PDF issues</span>
        </div>

        <div className="editions-grid">
          {displayIssues.map((issue) => {
            const pdfUrl = resolveIssuePdfUrl(issue.pdfUrl);
            const isSelected =
              mode === "full" && selectedIssue?.id === issue.id;

            return (
              <article
                key={issue.id}
                className={`edition-card ${isSelected ? "is-active" : ""}`}
              >
                <div className="edition-card-cover">
                  <img
                    src={issue.coverImage}
                    alt={`${issue.issueNumber} — ${issue.title}`}
                  />
                  <span className="edition-card-issue">{issue.issueNumber}</span>
                </div>

                <div className="edition-card-body">
                  <span className="edition-card-month">{issue.monthYear}</span>
                  <h3>{issue.title}</h3>
                  {issue.description && <p>{issue.description}</p>}

                  <div className="edition-card-actions">
                    {pdfUrl ? (
                      <>
                        <button
                          type="button"
                          className="btn edition-read-btn"
                          onClick={() => openReader(issue)}
                        >
                          <FileText size={14} />
                          {isSelected ? "Reading Now" : "Read PDF"}
                        </button>
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="edition-icon-link"
                          aria-label={`Open ${issue.monthYear} PDF in new tab`}
                          title="Open PDF in new tab"
                        >
                          <ExternalLink size={15} />
                        </a>
                        <a
                          href={pdfUrl}
                          download
                          className="edition-icon-link"
                          aria-label={`Download ${issue.monthYear} PDF`}
                          title="Download PDF"
                        >
                          <Download size={15} />
                        </a>
                      </>
                    ) : (
                      <span className="edition-pending">PDF coming soon</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {modalIssue && (
        <div
          className="edition-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${modalIssue.issueNumber} — ${modalIssue.title}`}
          onClick={() => setModalIssue(null)}
        >
          <div
            className="edition-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="edition-reader-bar">
              <div>
                <span className="edition-reader-kicker">
                  {modalIssue.issueNumber} · {modalIssue.monthYear}
                </span>
                <h2>{modalIssue.title}</h2>
              </div>

              <div className="edition-reader-actions">
                <a
                  href={resolveIssuePdfUrl(modalIssue.pdfUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                >
                  <ExternalLink size={14} />
                  Open Fullscreen
                </a>
                <a
                  href={resolveIssuePdfUrl(modalIssue.pdfUrl)}
                  download
                  className="btn"
                >
                  <Download size={14} />
                  Download
                </a>
                <button
                  type="button"
                  className="edition-modal-close"
                  onClick={() => setModalIssue(null)}
                  aria-label="Close PDF reader"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="edition-pdf-viewport edition-modal-viewport">
              <iframe
                src={`${resolveIssuePdfUrl(modalIssue.pdfUrl)}#view=FitH`}
                title={`${modalIssue.issueNumber} — ${modalIssue.title}`}
                className="edition-pdf-frame"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
