"use client";

import { ScrollReveal } from "@/components/motion/scroll-reveal";

export function CommunitySection() {
  return (
    <section className="bg-brand-bg-secondary py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <ScrollReveal>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            What We Do
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={0.1}>
          <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-brand-muted">
            We help Nashik students learn technology, build projects, and
            collaborate with a welcoming community.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
