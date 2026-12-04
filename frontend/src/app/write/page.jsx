"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ImagePlus,
  Send,
  Save,
  ArrowLeft,
  Eye
} from "lucide-react";
import { useCategories } from "../../data/useArticles";

export default function Write() {
  const router = useRouter();
  const categoryList = useCategories();
  const categories = categoryList.map((item) => item.name);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Lifestyle");
  const [image, setImage] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitStory = async (status) => {
    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          excerpt,
          author,
          category,
          image,
          content,
          status
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to save your story.");
        return;
      }

      window.dispatchEvent(new Event("articlesUpdated"));

      if (status === "draft") {
        setMessage("Your draft has been saved to the editorial studio.");
      } else if (data.article?.slug) {
        router.push(`/article/${data.article.slug}`);
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const saveDraft = () => {
    if (!title.trim()) {
      setMessage("Add a title before saving your draft.");
      return;
    }

    submitStory("draft");
  };

  const publishArticle = (event) => {
    event.preventDefault();

    if (!title.trim() || !excerpt.trim() || !author.trim() || !content.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (content.trim().split(/\s+/).length < 30) {
      setMessage("Your story needs at least 30 words before publishing.");
      return;
    }

    submitStory("published");
  };

  return (
    <section className="write-page">
      <div className="container write-container">

        <div className="write-topbar">
          <button
            type="button"
            className="write-back"
            onClick={() => router.back()}
          >
            <ArrowLeft size={15} /> Back
          </button>

          <span className="write-brand-label">
            BRANDKNEW EDITORIAL STUDIO
          </span>
        </div>

        <div className="write-heading">
          <span className="eyebrow">Your voice matters</span>
          <h1>Write a story.</h1>
          <p>
            Every meaningful story begins with an idea.
            Give yours a place to live.
          </p>
        </div>

        <form className="write-form" onSubmit={publishArticle}>

          <div className="write-main">
            <div className="form-group">
              <label htmlFor="article-title">Story title *</label>

              <input
                id="article-title"
                className="form-control write-title-input"
                placeholder="Give your story a title..."
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="article-excerpt">Short introduction *</label>

              <textarea
                id="article-excerpt"
                className="form-control write-excerpt-input"
                placeholder="A short introduction that makes people want to read..."
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="article-content">Your story *</label>

              <textarea
                id="article-content"
                className="form-control write-content-input"
                placeholder={
                  "Start writing here...\n\nSeparate paragraphs with a blank line."
                }
                value={content}
                onChange={(event) => setContent(event.target.value)}
                required
              />

              <div className="editor-word-count">
                {content.trim()
                  ? content.trim().split(/\s+/).length
                  : 0}{" "}
                words
              </div>
            </div>

            <div className="write-preview-note">
              <Eye size={17} />
              <span>
                Your story will appear as an editorial article
                when published.
              </span>
            </div>
          </div>

          <aside className="write-sidebar">
            <div className="write-sidebar-card">
              <h3>Story details</h3>

              <div className="form-group">
                <label htmlFor="article-author">Author name *</label>

                <input
                  id="article-author"
                  className="form-control"
                  placeholder="Your name"
                  value={author}
                  onChange={(event) => setAuthor(event.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="article-category">Category</label>

                <select
                  id="article-category"
                  className="form-control"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="article-image">Cover image URL</label>

                <div className="image-url-input">
                  <ImagePlus size={17} />

                  <input
                    id="article-image"
                    className="form-control"
                    placeholder="Paste image URL"
                    value={image}
                    onChange={(event) => setImage(event.target.value)}
                  />
                </div>
              </div>

              {image && (
                <div className="write-image-preview">
                  <img
                    src={image}
                    alt="Cover preview"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <div className="write-publish-actions">
                <button
                  type="button"
                  className="btn btn-outline write-save-button"
                  onClick={saveDraft}
                  disabled={submitting}
                >
                  <Save size={15} /> Save draft
                </button>

                <button
                  type="submit"
                  className="btn write-publish-button"
                  disabled={submitting}
                >
                  Publish story <Send size={15} />
                </button>
              </div>

              {message && (
                <p className="write-message" role="status">
                  {message}
                </p>
              )}
            </div>

            <div className="write-guidelines">
              <span className="eyebrow">A little guidance</span>
              <h4>Write with intention.</h4>
              <p>
                Choose a clear headline, introduce your idea
                thoughtfully and give every paragraph room to breathe.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
