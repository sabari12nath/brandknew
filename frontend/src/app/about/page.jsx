import Link from "next/link";
import { ArrowUpRight, Feather, Compass, Heart } from "lucide-react";

export default function About() {
  return (
    <main className="about-page">

      <section className="about-hero">
        <div className="container about-hero-inner">
          <span className="eyebrow">A little about us</span>
          <h1>
            Ideas deserve
            <br />
            <em>to be discovered.</em>
          </h1>
          <p>
            Brandknew is an independent editorial space for
            thoughtful stories, fresh perspectives and the
            things that make life interesting.
          </p>
          <a href="#our-story" className="btn">
            Discover our story <ArrowUpRight size={16} />
          </a>
        </div>
      </section>

      <section className="about-intro" id="our-story">
        <div className="container about-intro-grid">
          <div className="about-intro-image">
            <img
              src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200"
              alt="Creative editorial workspace"
            />
          </div>

          <div className="about-intro-content">
            <span className="eyebrow">Our story</span>
            <h2>A space for the curious.</h2>
            <p>
              We believe the best ideas often come from slowing
              down, looking closer and asking better questions.
            </p>
            <p>
              Brandknew brings together stories across lifestyle,
              design, culture and wellness. We want to make room
              for perspectives that inspire, inform and stay with
              you long after you've finished reading.
            </p>
            <p>
              Not just another place to scroll. A place to think,
              discover and connect.
            </p>
          </div>
        </div>
      </section>

      <section className="about-values">
        <div className="container">
          <div className="about-section-heading">
            <span className="eyebrow">What we believe</span>
            <h2>Our editorial values.</h2>
          </div>

          <div className="about-values-grid">
            <div className="about-value-card">
              <Feather size={25} />
              <h3>Thoughtful stories</h3>
              <p>
                We value substance over noise and stories
                that offer something worth remembering.
              </p>
            </div>

            <div className="about-value-card">
              <Compass size={25} />
              <h3>Curious perspectives</h3>
              <p>
                We explore new ideas, different viewpoints
                and the details that make our world richer.
              </p>
            </div>

            <div className="about-value-card">
              <Heart size={25} />
              <h3>Human connection</h3>
              <p>
                We believe good writing can create connection,
                understanding and a sense of belonging.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-cta">
        <div className="container about-cta-inner">
          <span className="eyebrow">Be part of the conversation</span>
          <h2>Have a story worth sharing?</h2>
          <p>
            We’re always interested in fresh ideas and
            thoughtful voices.
          </p>
          <Link href="/write" className="btn">
            Write for Brandknew <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

    </main>
  );
}
