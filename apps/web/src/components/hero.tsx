"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden" style={{ minHeight: "calc(100vh - 64px)" }}>
      <style>{`
        @keyframes heroFadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-fade { animation: none !important; opacity: 1 !important; }
        }
      `}</style>

      {/* ── Background scene ── */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* Layer 4 — Night sky */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotter/layer-4-sky-clouds-moon-stars.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center opacity-80"
        />
        {/* Layer 3 — Mountains */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotter/layer-3-mountains-vineyards-trimbakeshwar.png"
          alt=""
          className="absolute bottom-0 left-0 w-full object-cover object-bottom opacity-50"
          style={{ height: "60%" }}
        />
        {/* Layer 2 — Ghats & Godavari */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotter/layer-2-panchvati-ghats-godavari.png"
          alt=""
          className="absolute bottom-0 left-0 w-full object-cover object-bottom opacity-40"
          style={{ height: "45%" }}
        />

        {/* Gradient overlays for text readability */}
        <div className="absolute inset-0 bg-linear-to-r from-brand-bg/90 via-brand-bg/70 to-brand-bg/30 lg:via-brand-bg/50 lg:to-transparent" />
        <div className="absolute inset-0 bg-linear-to-b from-brand-bg/60 via-transparent to-brand-bg/80" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-brand-bg to-transparent" />
      </div>

      {/* ── Content ── */}
      <div className="relative mx-auto flex max-w-7xl items-center px-4 sm:px-6 lg:px-8" style={{ minHeight: "calc(100vh - 64px)" }}>
        <div className="w-full py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            {/* Headline */}
            <h1
              className="hero-fade text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
              style={{ animation: "heroFadeUp 0.6s ease-out 0.1s both" }}
            >
              Ideas Meet{" "}
              <span className="text-brand-yellow">Impact</span>
            </h1>

            {/* Description */}
            <p
              className="hero-fade mt-5 max-w-lg text-base leading-relaxed text-brand-muted sm:text-lg"
              style={{ animation: "heroFadeUp 0.6s ease-out 0.2s both" }}
            >
              A student-led tech community in Nashik where people learn, build,
              and collaborate.
            </p>

            {/* CTAs */}
            <div
              className="hero-fade mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:gap-4"
              style={{ animation: "heroFadeUp 0.6s ease-out 0.3s both" }}
            >
              <Link
                href="/community"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-brand-cyan px-6 py-3 text-sm font-semibold text-brand-bg transition-all hover:shadow-lg hover:shadow-brand-cyan/25"
              >
                Join the Community
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
