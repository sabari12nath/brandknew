"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play, Volume2, VolumeX } from "lucide-react";

export default function BrandFilm() {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <section className="brand-film-section" aria-label="BrandKnew brand film">
      <div className="container">
        <div className="brand-film-head">
          <div>
            <span className="eyebrow">BrandKnew in motion</span>
            <h2 className="section-title">
              Branding matters. <em>Because branding matters.</em>
            </h2>
          </div>

          <Link href="/about" className="brand-film-link">
            Our philosophy <ArrowRight size={15} />
          </Link>
        </div>

        <div className="brand-film-frame">
          <video
            ref={videoRef}
            className="brand-film-video"
            src="/videos/brandknew-intro.mp4"
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          <div className="brand-film-controls">
            <button
              type="button"
              className="brand-film-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause video" : "Play video"}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>

            <button
              type="button"
              className="brand-film-btn"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span>{isMuted ? "Unmute" : "Sound on"}</span>
            </button>
          </div>
        </div>

        <div className="brand-film-caption">
          <span>BRANDKNEW · CONTEMPORARY KNEWSMAGLOID</span>
          <span>PUBLISHED BY ISD GLOBAL</span>
        </div>
      </div>
    </section>
  );
}
