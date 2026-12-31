"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden" style={{ minHeight: "calc(100vh - 64px)" }}>
      {/* Nashik landscape background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotter/layer-3-mountains-vineyards-trimbakeshwar.png"
          alt=""
          className="h-full w-full object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-brand-bg/65" />
      </div>

      {/* ── Content ── */}
      <div className="relative mx-auto flex max-w-7xl items-center px-4 sm:px-6 lg:px-8" style={{ minHeight: "calc(100vh - 64px)" }}>
        <div className="w-full py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            {/* Headline */}
            <h1
              className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
            >
              Ideas Meet{" "}
              <span className="text-brand-yellow">Impact</span>
            </h1>

            {/* Description */}
            <p
              className="mt-5 max-w-lg text-base leading-relaxed text-brand-muted sm:text-lg"
            >
              A student-led tech community in Nashik where people learn, build,
              and collaborate.
            </p>

            {/* CTAs */}
            <div
              className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:gap-4"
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
