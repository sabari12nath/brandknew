
"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Something went wrong. Please try again.");
        return;
      }

      setMessage(data.message || "Thank you for subscribing!");
      if (!data.alreadySubscribed) {
        setEmail("");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    }
  };

  return (
    <section className="newsletter">
      <div className="container">
        <span className="eyebrow">The Brandknew letter</span>

        <h2>A little inspiration,<br /><em>delivered thoughtfully.</em></h2>

        <p>
          Get our latest stories, ideas and perspectives
          delivered straight to your inbox.
        </p>

        <form className="newsletter-form" onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <button type="submit" aria-label="Subscribe">
            Subscribe <ArrowRight size={16} />
          </button>
        </form>

        {message && (
          <p className="newsletter-message" role="status">
            {message}
          </p>
        )}

        <span className="newsletter-small">
          No noise. Just good stories. Unsubscribe anytime.
        </span>
      </div>
    </section>
  );
}
