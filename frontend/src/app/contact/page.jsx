"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Send } from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General enquiry",
    message: ""
  });

  const [status, setStatus] = useState("");

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus(data.error || "Unable to send your message.");
        return;
      }

      setStatus(data.message || "Thank you. Your message has been received.");
      setForm({
        name: "",
        email: "",
        subject: "General enquiry",
        message: ""
      });
    } catch {
      setStatus("Something went wrong. Please try again.");
    }
  };

  return (
    <main className="contact-page">

      <section className="contact-hero">
        <div className="container">
          <span className="eyebrow">Let's connect</span>
          <h1>We'd love to<br /><em>hear from you.</em></h1>
          <p>
            Have a question, an idea or a story to share?
            Drop us a message.
          </p>
        </div>
      </section>

      <section className="contact-content">
        <div className="container contact-grid">

          <div className="contact-info">
            <span className="eyebrow">Get in touch</span>
            <h2>Every good conversation starts somewhere.</h2>
            <p>
              Whether you're interested in contributing,
              collaborating or simply saying hello, we're
              always open to hearing from you.
            </p>

            <div className="contact-detail">
              <div className="contact-detail-icon">
                <Mail size={19} />
              </div>
              <div>
                <span>Email</span>
                <p>hello@brandknew.com</p>
              </div>
            </div>

            <div className="contact-detail">
              <div className="contact-detail-icon">
                <MapPin size={19} />
              </div>
              <div>
                <span>Our approach</span>
                <p>Independent. Curious. Everywhere.</p>
              </div>
            </div>

            <div className="contact-note">
              <span className="eyebrow">For contributors</span>
              <p>
                Have an article idea? Select Editorial contribution in the
                form and share your perspective with Brandknew.
              </p>
              <Link href="/explore">Explore published stories →</Link>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <h3>Send us a message</h3>
            <p>Fill in the details below and tell us what's on your mind.</p>

            <div className="form-group">
              <label htmlFor="contact-name">Your name *</label>
              <input
                id="contact-name"
                className="form-control"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="contact-email">Email address *</label>
              <input
                id="contact-email"
                className="form-control"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="contact-subject">Subject</label>
              <select
                id="contact-subject"
                className="form-control"
                name="subject"
                value={form.subject}
                onChange={handleChange}
              >
                <option>General enquiry</option>
                <option>Editorial contribution</option>
                <option>Partnership</option>
                <option>Feedback</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="contact-message">Your message *</label>
              <textarea
                id="contact-message"
                className="form-control"
                name="message"
                value={form.message}
                onChange={handleChange}
                placeholder="Write your message here..."
                required
              />
            </div>

            <button type="submit" className="btn contact-submit">
              Send message <Send size={15} />
            </button>

            {status && (
              <p className="contact-status" role="status">
                {status}
              </p>
            )}
          </form>

        </div>
      </section>
    </main>
  );
}
